from typing import List
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import LinearRegression


def evaluate_transaction_risk(amount: float, velocity_1h: int, baseline_amounts: List[float]) -> dict:
    """
    Uses Scikit-learn IsolationForest over historical account amounts to produce
    a risk indicator score (0-100). Output is strictly a risk indicator, never proof of fraud.
    """
    history = np.array(baseline_amounts or [12000.0, 18500.0, 22000.0, 16000.0, 25000.0]).reshape(-1, 1)
    model = IsolationForest(contamination=0.1, random_state=42)
    model.fit(history)

    decision = float(model.decision_function(np.array([[amount]]))[0])
    velocity_penalty = min(35.0, max(0.0, (velocity_1h - 1) * 12.0))
    raw_score = max(5.0, min(95.0, (0.5 - decision) * 100.0 + velocity_penalty))
    level = "high" if raw_score >= 68 else "medium" if raw_score >= 36 else "low"

    return {
        "risk_score": round(raw_score, 2),
        "risk_level": level,
        "advisory": f"Automated risk indicator only (not proof of fraud): {round(raw_score, 1)}/100 ({level}).",
    }


def forecast_monthly_sales(monthly_revenue: List[float], horizon: int = 3) -> dict:
    """
    Uses Pandas + Scikit-learn LinearRegression to forecast upcoming monthly revenue.
    """
    df = pd.DataFrame({"month_idx": np.arange(len(monthly_revenue)), "revenue": monthly_revenue})
    reg = LinearRegression()
    reg.fit(df[["month_idx"]], df["revenue"])

    future_idx = np.arange(len(monthly_revenue), len(monthly_revenue) + horizon).reshape(-1, 1)
    preds = np.maximum(0, reg.predict(future_idx))
    return {
        "slope_per_month": round(float(reg.coef_[0]), 2),
        "predictions": [round(float(p), 2) for p in preds],
    }
