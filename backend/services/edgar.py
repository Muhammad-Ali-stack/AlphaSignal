import os
import re
import httpx
from bs4 import BeautifulSoup
from typing import Optional
import asyncio

HEADERS = {
    "User-Agent": os.getenv("SEC_USER_AGENT", "AlphaSignal dev@alphasignal.com"),
    "Accept-Encoding": "gzip, deflate",
    "Host": "www.sec.gov"
}


async def get_cik(ticker: str) -> Optional[str]:
    url = f"https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=&CIK={ticker}&type=8-K&dateb=&owner=include&count=10&search_text="
    async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        match = re.search(r"CIK=(\d+)", resp.url.path + resp.text)
        if match:
            return match.group(1).zfill(10)
    return None


async def get_8k_filings(cik: str, limit: int = 8) -> list[dict]:
    url = f"https://data.sec.gov/submissions/CIK{cik}.json"
    async with httpx.AsyncClient(headers={
        "User-Agent": os.getenv("SEC_USER_AGENT", "AlphaSignal dev@alphasignal.com")
    }) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        data = resp.json()

    filings = data.get("filings", {}).get("recent", {})
    forms = filings.get("form", [])
    dates = filings.get("filingDate", [])
    accessions = filings.get("accessionNumber", [])
    documents = filings.get("primaryDocument", [])

    results = []
    for form, date, acc, doc in zip(forms, dates, accessions, documents):
        if form == "8-K" and len(results) < limit:
            results.append({
                "date": date,
                "accession": acc.replace("-", ""),
                "accession_raw": acc,
                "primary_doc": doc,
                "cik": cik
            })
    return results


async def fetch_filing_text(cik: str, accession: str, filename: str) -> Optional[str]:
    index_url = f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession}/{filename}"
    async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=30) as client:
        try:
            resp = await client.get(index_url)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "html.parser")
            for tag in soup(["script", "style", "meta", "link"]):
                tag.decompose()
            text = soup.get_text(separator="\n", strip=True)
            text = re.sub(r'\n{3,}', '\n\n', text)
            return text[:50000]
        except Exception as e:
            print(f"[EDGAR] Failed to fetch {index_url}: {e}")
            return None


async def get_transcripts(ticker: str, limit: int = 4) -> list[dict]:
    print(f"[EDGAR] Fetching transcripts for {ticker}...")
    cik = await get_cik(ticker)
    if not cik:
        raise ValueError(f"Could not resolve CIK for ticker: {ticker}")

    print(f"[EDGAR] Resolved CIK: {cik}")
    filings = await get_8k_filings(cik, limit=limit * 2)
    print(f"[EDGAR] Found {len(filings)} 8-K filings")

    transcripts = []
    for filing in filings:
        if len(transcripts) >= limit:
            break
        text = await fetch_filing_text(filing["cik"], filing["accession"], filing["primary_doc"])
        if text and len(text) > 1000:
            transcripts.append({
                "ticker": ticker,
                "date": filing["date"],
                "accession": filing["accession_raw"],
                "text": text,
                "char_count": len(text)
            })
            print(f"[EDGAR] ✓ {filing['date']} — {len(text):,} chars")
        await asyncio.sleep(0.15)

    print(f"[EDGAR] Returning {len(transcripts)} transcripts for {ticker}")
    return transcripts