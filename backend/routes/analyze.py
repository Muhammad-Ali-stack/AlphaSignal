from fastapi import APIRouter, HTTPException
from models.schemas import AnalyzeRequest, AnalyzeResponse, SentimentScore
from services.vectorstore import retrieve_context, get_stored_calls
from services.llm import analyze_transcript

router = APIRouter()

DEFAULT_QUERY = (
    "What is management's tone and forward guidance? "
    "Were earnings expectations met or missed? "
    "What are the key risks and opportunities mentioned?"
)

@router.post("/analyze", response_model=AnalyzeResponse, tags=["Analysis"])
async def analyze_earnings_call(req: AnalyzeRequest):
    ticker = req.ticker.upper()
    stored_calls = await get_stored_calls(ticker)
    if not stored_calls:
        raise HTTPException(status_code=400, detail=f"No data for {ticker}. Call POST /api/ingest first.")
    context = await retrieve_context(ticker=ticker, query=req.query or DEFAULT_QUERY, top_k=6)
    if not context:
        raise HTTPException(status_code=404, detail=f"Could not retrieve context for {ticker}.")
    most_recent_date = stored_calls[0]["date"]
    result = await analyze_transcript(ticker=ticker, date=most_recent_date, transcript=context)
    return AnalyzeResponse(
        ticker=ticker,
        call_date=most_recent_date,
        signal=result["signal"],
        confidence=result["confidence"],
        sentiment=SentimentScore(label=result["sentiment_label"], score=result["sentiment_score"]),
        summary=result["summary"],
        key_phrases=result.get("key_phrases", []),
        reasoning=result["reasoning"],
        model_used=result["model_used"]
    )