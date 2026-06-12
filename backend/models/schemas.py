from pydantic import BaseModel
from typing import Optional, Literal


class IngestRequest(BaseModel):
    ticker: str
    company_name: str
    limit: int = 4


class IngestResponse(BaseModel):
    ticker: str
    calls_ingested: int
    message: str


class AnalyzeRequest(BaseModel):
    ticker: str
    query: Optional[str] = None


class SentimentScore(BaseModel):
    label: Literal["positive", "negative", "neutral"]
    score: float


class AnalyzeResponse(BaseModel):
    ticker: str
    call_date: Optional[str]
    signal: Literal["UP", "DOWN", "NEUTRAL"]
    confidence: float
    sentiment: SentimentScore
    summary: str
    key_phrases: list[str]
    reasoning: str
    model_used: str


class EvaluationResult(BaseModel):
    ticker: str
    call_date: str
    predicted_signal: Literal["UP", "DOWN", "NEUTRAL"]
    actual_movement: Literal["UP", "DOWN", "NEUTRAL"]
    correct: bool
    price_change_pct: float


class EvaluateResponse(BaseModel):
    ticker: str
    total_calls: int
    accuracy: float
    f1_score: float
    results: list[EvaluationResult]


class HealthResponse(BaseModel):
    status: str
    qdrant: str
    llm: str
    version: str = "1.0.0"