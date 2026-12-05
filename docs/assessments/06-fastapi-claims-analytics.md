# Assessment 06 - FastAPI claims analytics

## Objective

Build synthetic claim volumes, processing-time, anomaly indicators, and reports without automated underwriting decisions.

## Implementation map

FastAPI `/v1/claims/analyze` computes descriptive statistics and indexed outlier flags; fixed synthetic summary available to authorized roles through Express.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Record synthetic fixture outputs and explain why descriptive indicators are not decisions. Include empty, oversized, and valid request cases.
- [ ] Focused Git commit links this implementation to assessment 06.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
