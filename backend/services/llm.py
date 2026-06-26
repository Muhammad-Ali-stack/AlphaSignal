import os
import json
import re
from typing import Literal
from groq import AsyncGroq
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

groq_client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY"))
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"
GEMINI_MODEL = "gemini-2.0-flash"

SYSTEM_PROMPT = """You are AlphaSignal, an expert financial analyst specializing in 
earnings call analysis. Your job is to analyze earnings call transcripts and predict 
short-term stock market movement (1-3 days after the call).
Always respond in valid JSON only. No markdown, no preamble."""

ANALYSIS_PROMPT = """Analyze this earnings call transcript and predict stock movement.

Ticker: {ticker}
Call Date: {date}
Transcript:
---
{transcript}
---

Respond ONLY with this JSON:
{{
  "signal": "UP" | "DOWN" | "NEUTRAL",
  "confidence": 0.0-1.0,
  "sentiment_label": "positive" | "negative" | "neutral",
  "sentiment_score": 0.0-1.0,
  "summary": "2-3 sentence summary",
  "key_phrases": ["phrase1", "phrase2", "phrase3", "phrase4", "phrase5"],
  "reasoning": "2-3 sentences explaining the signal"
}}"""


async def analyze_transcript(ticker: str, date: str, transcript: str, prefer_model: str = "groq") -> dict:
    prompt = ANALYSIS_PROMPT.format(ticker=ticker, date=date, transcript=transcript[:12000])
    if len(transcript) > 10000 or prefer_model == "gemini":
        return await _analyze_with_gemini(ticker, date, transcript)
    try:
        return await _analyze_with_groq(prompt)
    except Exception as e:
        print(f"[LLM] Groq failed ({e}), falling back to Gemini...")
        return await _analyze_with_gemini(ticker, date, transcript)


async def _analyze_with_groq(prompt: str) -> dict:
    print(f"[LLM] Using Groq ({GROQ_MODEL})...")
    response = await groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt}
        ],
        temperature=0.1,
        max_tokens=1024,
    )
    return _parse_llm_response(response.choices[0].message.content, model_used=GROQ_MODEL)


async def _analyze_with_gemini(ticker: str, date: str, transcript: str) -> dict:
    print(f"[LLM] Using Gemini ({GEMINI_MODEL})...")
    model = genai.GenerativeModel(model_name=GEMINI_MODEL, system_instruction=SYSTEM_PROMPT)
    prompt = ANALYSIS_PROMPT.format(ticker=ticker, date=date, transcript=transcript[:800000])
    response = await model.generate_content_async(
        prompt,
        generation_config=genai.types.GenerationConfig(temperature=0.1, max_output_tokens=1024)
    )
    return _parse_llm_response(response.text, model_used=GEMINI_MODEL)


def _parse_llm_response(raw: str, model_used: str) -> dict:
    raw = re.sub(r"```json\s*|\s*```", "", raw).strip()
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as e:
        print(f"[LLM] JSON parse error: {e}")
        return {
            "signal": "NEUTRAL", "confidence": 0.5,
            "sentiment_label": "neutral", "sentiment_score": 0.5,
            "summary": "Analysis could not be completed.",
            "key_phrases": [], "reasoning": "LLM response could not be parsed.",
            "model_used": model_used
        }
    data["signal"] = data.get("signal", "NEUTRAL").upper()
    if data["signal"] not in ["UP", "DOWN", "NEUTRAL"]:
        data["signal"] = "NEUTRAL"
    data["confidence"] = max(0.0, min(1.0, float(data.get("confidence", 0.5))))
    data["model_used"] = model_used
    return data


async def health_check() -> str:
    try:
        resp = await groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[{"role": "user", "content": "Say OK"}],
            max_tokens=5
        )
        return f"groq:{GROQ_MODEL}"
    except Exception:
        try:
            model = genai.GenerativeModel(GEMINI_MODEL)
            await model.generate_content_async("Say OK")
            return f"gemini:{GEMINI_MODEL}"
        except Exception:
            return "unavailable"