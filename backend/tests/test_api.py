from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["ok"] is True


def test_reject_sensitive_payment_fields():
    res = client.post("/api/v1/payments/intent", json={"amount": 1000, "cvv": "123"})
    assert res.status_code == 400


def test_risk_indicator_response():
    res = client.post("/api/v1/ai/risk-evaluate", json={"amount": 250000, "velocity_1h": 4})
    assert res.status_code == 200
    assert "risk_score" in res.json()
