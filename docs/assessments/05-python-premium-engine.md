# Assessment 05 - Python premium and eligibility engine

## Objective

Implement versioned premium, deductible, coverage, date eligibility, and claim calculations using Decimal.

## Implementation map

FastAPI `/v1/premium/calculate` uses Decimal and half-up rounding; API stores rule version. API eligibility/coverage constraints check policy effective dates and claim limits.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Capture boundary examples and test results for rating factor, dates, deductible, limit, and currency rounding. Explain the synthetic formula.
- [ ] Focused Git commit links this implementation to assessment 05.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
