import os
import hashlib
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
from sentence_transformers import SentenceTransformer
from typing import Optional

COLLECTION = os.getenv("QDRANT_COLLECTION", "alphasignal_transcripts")
QDRANT_HOST = os.getenv("QDRANT_HOST", "localhost")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", 6333))
EMBED_MODEL = "all-MiniLM-L6-v2"
VECTOR_DIM = 384
CHUNK_SIZE = 800
CHUNK_OVERLAP = 100

_client: Optional[AsyncQdrantClient] = None
_embedder: Optional[SentenceTransformer] = None


def get_embedder() -> SentenceTransformer:
    global _embedder
    if _embedder is None:
        print(f"[VectorStore] Loading embedder...")
        _embedder = SentenceTransformer(EMBED_MODEL)
    return _embedder


async def get_client() -> AsyncQdrantClient:
    global _client
    if _client is None:
        _client = AsyncQdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)
    return _client


def chunk_text(text: str) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        chunk = text[start:start + CHUNK_SIZE].strip()
        if chunk:
            chunks.append(chunk)
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks


def make_id(ticker: str, date: str, chunk_idx: int) -> int:
    raw = f"{ticker}_{date}_{chunk_idx}"
    return int(hashlib.md5(raw.encode()).hexdigest()[:8], 16)


async def ensure_collection():
    client = await get_client()
    existing = await client.get_collections()
    names = [c.name for c in existing.collections]
    if COLLECTION not in names:
        await client.create_collection(
            collection_name=COLLECTION,
            vectors_config=VectorParams(size=VECTOR_DIM, distance=Distance.COSINE)
        )
        print(f"[VectorStore] Created collection: {COLLECTION}")


async def ingest_transcript(ticker: str, date: str, text: str) -> int:
    await ensure_collection()
    client = await get_client()
    embedder = get_embedder()
    chunks = chunk_text(text)
    print(f"[VectorStore] Ingesting {len(chunks)} chunks for {ticker} ({date})")
    points = [
        PointStruct(
            id=make_id(ticker, date, i),
            vector=embedder.encode(chunk).tolist(),
            payload={"ticker": ticker, "date": date, "chunk_idx": i, "text": chunk}
        )
        for i, chunk in enumerate(chunks)
    ]
    for i in range(0, len(points), 100):
        await client.upsert(collection_name=COLLECTION, points=points[i:i+100])
    return len(chunks)


async def retrieve_context(ticker: str, query: str, top_k: int = 6) -> str:
    await ensure_collection()
    client = await get_client()
    embedder = get_embedder()
    query_vector = embedder.encode(query).tolist()
    results = await client.query_points(
        collection_name=COLLECTION,
        query=query_vector,
        query_filter=Filter(must=[FieldCondition(key="ticker", match=MatchValue(value=ticker))]),
        limit=top_k
    )
    points = results.points
    if not points:
        return ""
    points.sort(key=lambda r: (r.payload["date"], r.payload["chunk_idx"]), reverse=True)
    return "\n\n---\n\n".join([
        f"[{r.payload['date']} | chunk {r.payload['chunk_idx']}]\n{r.payload['text']}"
        for r in points
    ])


async def get_stored_calls(ticker: str) -> list[dict]:
    client = await get_client()
    try:
        results, _ = await client.scroll(
            collection_name=COLLECTION,
            scroll_filter=Filter(must=[FieldCondition(key="ticker", match=MatchValue(value=ticker))]),
            limit=1000, with_payload=True, with_vectors=False
        )
        dates = {}
        for r in results:
            d = r.payload["date"]
            dates[d] = dates.get(d, 0) + 1
        return [{"date": d, "chunks": c} for d, c in sorted(dates.items(), reverse=True)]
    except Exception:
        return []


async def health_check() -> str:
    try:
        client = await get_client()
        await client.get_collections()
        return "healthy"
    except Exception as e:
        return f"unhealthy: {e}"