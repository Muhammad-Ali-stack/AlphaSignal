import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from routes.ingest import router as ingest_router
from routes.analyze import router as analyze_router
from routes.evaluate import router as evaluate_router
from models.schemas import HealthResponse
from services.vectorstore import health_check as qdrant_health
from services.llm import health_check as llm_health

load_dotenv()

app = FastAPI(
    title="AlphaSignal API",
    description="AI-powered earnings call analysis and market movement prediction.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest_router, prefix="/api")
app.include_router(analyze_router, prefix="/api")
app.include_router(evaluate_router, prefix="/api")


@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health():
    qdrant_status = await qdrant_health()
    llm_status = await llm_health()
    overall = "healthy" if "healthy" in qdrant_status and "unavailable" not in llm_status else "degraded"
    return HealthResponse(status=overall, qdrant=qdrant_status, llm=llm_status)


@app.get("/", tags=["System"])
async def root():
    return {"name": "AlphaSignal API", "version": "1.0.0", "docs": "/docs", "status": "running"}