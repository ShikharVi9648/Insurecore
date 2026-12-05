from decimal import Decimal, ROUND_HALF_UP
from statistics import mean
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="InsureCore Analytics", version="1.0.0", description="Synthetic-data calculations and descriptive claims indicators. Not an underwriting decision service.")


class PremiumInput(BaseModel):
    base_rate: Decimal = Field(ge=0, le=Decimal("1"))
    coverage_limit: Decimal = Field(gt=0, le=Decimal("1000000000"))
    risk_factor: Decimal = Field(ge=Decimal("0.1"), le=Decimal("10"))
    deductible: Decimal = Field(ge=0)
    term_days: int = Field(ge=30, le=365)
    rule_version: str = Field(min_length=1, max_length=40)


class PremiumOutput(BaseModel):
    annual_premium: Decimal
    term_premium: Decimal
    rule_version: str
    methodology: str


@app.get("/health/live")
def liveness():
    return {"status": "ok"}


@app.get("/health/ready")
def readiness():
    return {"status": "ready"}


@app.post("/v1/premium/calculate", response_model=PremiumOutput)
def calculate_premium(data: PremiumInput):
    # Learning formula: exposure x product rate x bounded synthetic risk multiplier.
    # Decimal arithmetic and explicit versions make results repeatable and reviewable.
    deductible_credit = min(data.deductible / data.coverage_limit, Decimal("0.25"))
    factor = max(Decimal("0.75"), data.risk_factor - deductible_credit)
    annual = (data.coverage_limit * data.base_rate * factor).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    term = (annual * Decimal(data.term_days) / Decimal(365)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return PremiumOutput(annual_premium=annual, term_premium=term, rule_version=data.rule_version, methodology="coverage_limit x base_rate x bounded_risk_factor; synthetic educational rule")


class ClaimObservation(BaseModel):
    amount: Decimal = Field(gt=0, le=Decimal("100000000"))
    processing_days: int = Field(ge=0, le=3650)
    status: Literal["submitted", "under_review", "approved", "rejected", "appealed", "settled"]


class AnalyticsInput(BaseModel):
    observations: list[ClaimObservation] = Field(min_length=1, max_length=10000)


@app.post("/v1/claims/analyze")
def analyze_claims(data: AnalyticsInput):
    amounts = [float(row.amount) for row in data.observations]
    days = [row.processing_days for row in data.observations]
    avg = mean(amounts)
    # The threshold is a simple descriptive flag for learner demonstration only.
    flagged = [i for i, value in enumerate(amounts) if value > max(avg * 3, 10000)]
    return {"count": len(amounts), "average_amount": round(avg, 2), "average_processing_days": round(mean(days), 2), "status_counts": {status: sum(row.status == status for row in data.observations) for status in ("submitted", "under_review", "approved", "rejected", "appealed", "settled")}, "descriptive_outlier_indexes": flagged, "warning": "Synthetic descriptive indicators only; do not use for automated underwriting or real claim decisions."}


@app.get("/v1/claims/summary")
def sample_summary():
    # Stable synthetic fixture, intentionally independent from any real person or insurer.
    observations = [ClaimObservation(amount=Decimal("1200"), processing_days=4, status="settled"), ClaimObservation(amount=Decimal("2300"), processing_days=8, status="under_review"), ClaimObservation(amount=Decimal("48000"), processing_days=17, status="submitted"), ClaimObservation(amount=Decimal("900"), processing_days=3, status="rejected")]
    return analyze_claims(AnalyticsInput(observations=observations))
