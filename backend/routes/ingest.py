from fastapi import APIRouter, HTTPException
from models.schemas import IngestRequest, IngestResponse
from services.edgar import get_transcripts
from services.vectorstore import ingest_transcript

router = APIRouter()

@router.post("/ingest", response_model=IngestResponse, tags=["Data"])
async def ingest_earnings_calls(req: IngestRequest):
    try:
        transcripts = await get_transcripts(req.ticker.upper(), limit=req.limit)
        if not transcripts:
            raise HTTPException(status_code=404, detail=f"No transcripts found for {req.ticker}.")
        ingested = 0
        for t in transcripts:
            chunks = await ingest_transcript(ticker=t["ticker"], date=t["date"], text=t["text"])
            if chunks > 0:
                ingested += 1
        return IngestResponse(
            ticker=req.ticker.upper(),
            calls_ingested=ingested,
            message=f"Successfully ingested {ingested} earnings calls for {req.ticker.upper()}."
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")