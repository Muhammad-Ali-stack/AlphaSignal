from fastapi import APIRouter, HTTPException
from models.schemas import EvaluateResponse, EvaluationResult
from services.vectorstore import get_stored_calls, retrieve_context
from services.llm import analyze_transcript
from services.prices import get_movement_label, calculate_metrics

router = APIRouter()

@router.get("/evaluate/{ticker}", response_model=EvaluateResponse, tags=["Evaluation"])
async def evaluate_model(ticker: str, days_after: int = 3):
    ticker = ticker.upper()
    stored_calls = await get_stored_calls(ticker)
    if not stored_calls:
        raise HTTPException(status_code=400, detail=f"No data for {ticker}. Call POST /api/ingest first.")
    query = "What is management's tone and forward guidance? Were earnings expectations met or missed?"
    results = []
    for call in stored_calls:
        price_data = get_movement_label(ticker, call["date"], days_after=days_after)
        if not price_data:
            continue
        context = await retrieve_context(ticker=ticker, query=query, top_k=5)
        if not context:
            continue
        prediction = await analyze_transcript(ticker=ticker, date=call["date"], transcript=context)
        results.append(EvaluationResult(
            ticker=ticker,
            call_date=call["date"],
            predicted_signal=prediction["signal"],
            actual_movement=price_data["actual"],
            correct=(prediction["signal"] == price_data["actual"]),
            price_change_pct=price_data["price_change_pct"]
        ))
    if not results:
        raise HTTPException(status_code=404, detail=f"Could not evaluate {ticker} — no price data available.")
    metrics = calculate_metrics([r.model_dump() for r in results])
    return EvaluateResponse(
        ticker=ticker,
        total_calls=len(results),
        accuracy=metrics["accuracy"],
        f1_score=metrics["f1_score"],
        results=results
    )