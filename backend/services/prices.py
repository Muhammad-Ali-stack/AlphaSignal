import yfinance as yf
from datetime import datetime, timedelta
from typing import Optional

MOVEMENT_THRESHOLD = 0.005


def get_movement_label(ticker: str, call_date: str, days_after: int = 3) -> Optional[dict]:
    try:
        call_dt = datetime.strptime(call_date, "%Y-%m-%d")
        start = (call_dt - timedelta(days=5)).strftime("%Y-%m-%d")
        end = (call_dt + timedelta(days=days_after + 5)).strftime("%Y-%m-%d")
        hist = yf.Ticker(ticker).history(start=start, end=end)
        if hist.empty:
            return None
        before = hist[hist.index.date <= call_dt.date()]
        after = hist[hist.index.date > call_dt.date()]
        if before.empty or after.empty:
            return None
        price_before = float(before["Close"].iloc[-1])
        price_after = float(after.head(days_after)["Close"].iloc[-1])
        change_pct = (price_after - price_before) / price_before
        label = "UP" if change_pct > MOVEMENT_THRESHOLD else "DOWN" if change_pct < -MOVEMENT_THRESHOLD else "NEUTRAL"
        return {
            "actual": label,
            "price_change_pct": round(change_pct * 100, 2),
            "price_before": round(price_before, 2),
            "price_after": round(price_after, 2)
        }
    except Exception as e:
        print(f"[Prices] Error for {ticker} on {call_date}: {e}")
        return None


def calculate_metrics(results: list[dict]) -> dict:
    if not results:
        return {"accuracy": 0.0, "f1_score": 0.0}
    total = len(results)
    correct = sum(1 for r in results if r["correct"])
    accuracy = correct / total
    f1s = []
    for label in ["UP", "DOWN", "NEUTRAL"]:
        tp = sum(1 for r in results if r["predicted_signal"] == label and r["actual_movement"] == label)
        fp = sum(1 for r in results if r["predicted_signal"] == label and r["actual_movement"] != label)
        fn = sum(1 for r in results if r["predicted_signal"] != label and r["actual_movement"] == label)
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
        f1s.append(f1)
    return {"accuracy": round(accuracy, 4), "f1_score": round(sum(f1s) / len(f1s), 4)}