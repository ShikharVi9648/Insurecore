from decimal import Decimal

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_premium_uses_decimal_rule_and_version():
    response = client.post("/v1/premium/calculate", json={"base_rate":"0.0125","coverage_limit":"500000","risk_factor":"1","deductible":"1000","term_days":365,"rule_version":"home-2026.1"})
    assert response.status_code == 200
    assert response.json()["annual_premium"] == "6237.50"
    assert response.json()["rule_version"] == "home-2026.1"


def test_premium_rejects_out_of_range_risk():
    response = client.post("/v1/premium/calculate", json={"base_rate":"0.01","coverage_limit":"50000","risk_factor":"99","deductible":"100","term_days":365,"rule_version":"v1"})
    assert response.status_code == 422


def test_analytics_is_descriptive_and_synthetic():
    response = client.get("/v1/claims/summary")
    assert response.status_code == 200
    assert "do not use for automated underwriting" in response.json()["warning"]
    assert response.json()["count"] == 4


def test_claim_analysis_rejects_empty_sample():
    assert client.post("/v1/claims/analyze", json={"observations":[]}).status_code == 422
