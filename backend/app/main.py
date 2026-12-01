import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr, Field

from app.ml.fraud_and_forecast import evaluate_transaction_risk, forecast_monthly_sales

app = FastAPI(
    title="SJ GROUP OF COMPANIES API",
    version="1.0.0",
    description="FastAPI backend supporting Web, Flutter Android, and Flutter iOS clients.",
)


class PaymentIntentRequest(BaseModel):
    amount: float = Field(gt=0)
    currency: str = Field(default="INR", max_length=8)
    method: str = Field(default="upi_sandbox")
    cvv: str | None = None
    upi_pin: str | None = None


class RiskAnalyzeRequest(BaseModel):
    amount: float = Field(gt=0)
    velocity_1h: int = Field(default=1, ge=0)
    baseline_amounts: list[float] = Field(default_factory=list)


class ForecastRequest(BaseModel):
    monthly_revenue: list[float] = Field(min_length=3)
    horizon: int = Field(default=3, ge=1, le=12)


@app.get("/health")
def health():
    return {"ok": True, "service": "SJ GROUP OF COMPANIES FastAPI", "env": os.getenv("APP_ENV", "development")}


@app.post("/api/v1/payments/intent")
def create_payment_intent(payload: PaymentIntentRequest):
    if payload.cvv is not None or payload.upi_pin is not None:
        raise HTTPException(status_code=400, detail="CVV and UPI PIN values must never be transmitted or stored.")
    return {"status": "intent_created", "amount": payload.amount, "currency": payload.currency, "sandbox": True}


@app.post("/api/v1/ai/risk-evaluate")
def risk_evaluate(payload: RiskAnalyzeRequest):
    return evaluate_transaction_risk(payload.amount, payload.velocity_1h, payload.baseline_amounts)


@app.post("/api/v1/ai/sales-forecast")
def sales_forecast(payload: ForecastRequest):
    return forecast_monthly_sales(payload.monthly_revenue, payload.horizon)
