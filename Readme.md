# AlphaSignal 📈

> AI-powered earnings call analysis → market movement prediction

AlphaSignal ingests SEC EDGAR earnings call transcripts, uses RAG + LLM to extract sentiment and forward guidance signals, and predicts short-term stock movement (UP / DOWN / NEUTRAL).

**Stack:** FastAPI · Qdrant · LangChain · Groq (Llama 4) · Gemini Flash · React · Vite · Tailwind

---

## Quickstart

### 1. Clone & setup backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Fill in GROQ_API_KEY and GEMINI_API_KEY in .env
```

### 2. Start Qdrant (Docker)

```bash
docker run -p 6333:6333 -v $(pwd)/qdrant_storage:/qdrant/storage qdrant/qdrant
```

### 3. Start the API

```bash
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 4. Start React frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend at: http://localhost:5173

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/ingest` | Fetch & embed earnings calls from SEC EDGAR |
| POST | `/api/analyze` | Run LLM analysis → signal prediction |
| GET | `/api/evaluate/{ticker}` | Accuracy + F1 vs. actual price movement |
| GET | `/health` | System health check |

---

## How It Works
SEC EDGAR (free) → 8-K filings → transcript text
↓
Chunked + embedded (all-MiniLM-L6-v2) → Qdrant vector store
↓
RAG retrieval → relevant context chunks
↓
Groq / Gemini LLM → structured JSON analysis
↓
Signal: UP / DOWN / NEUTRAL + confidence + reasoning
↓
yfinance → actual price movement → accuracy evaluation

---

## Free API Keys

- **Groq** (primary LLM, no credit card required): https://console.groq.com
- **Google AI Studio** (Gemini fallback, 1M token context): https://aistudio.google.com

---

## Accuracy

Stock movement prediction is inherently hard — industry benchmarks typically range from 47–63% accuracy.

AlphaSignal uses RAG to ground predictions in actual transcript content rather than relying on parametric LLM knowledge, which improves signal quality over naive zero-shot approaches.

Run `/api/evaluate/{ticker}` after ingesting data to see live accuracy and F1 metrics for your own tickers.