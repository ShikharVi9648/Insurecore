# Assessment 02 - Insurance backend APIs

## Objective

Implement quote, policy issue, renewal, endorsement, claim, evidence, assessment, appeal, settlement, and webhook APIs.

## Implementation map

Express REST API in `apps/api/src/server.ts`; request validation, short-lived JWTs, role guards, safe errors, health probes, and Swagger UI. Claim state transitions are versioned and transactional.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Export OpenAPI from `/docs`; include request/response examples and capture successful and rejected calls. Endorsement decisions use the approval table and API audit history.
- [ ] Focused Git commit links this implementation to assessment 02.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
