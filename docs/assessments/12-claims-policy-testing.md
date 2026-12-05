# Assessment 12 - Claims and policy testing

## Objective

Test expiry/coverage, duplicate claims, concurrent approvals, payout idempotency, and document authorization.

## Implementation map

Python calculation tests, TypeScript transition/integration adapter tests, and web role-capability checks. PostgreSQL constraints and claim version locks cover persistence/concurrency paths.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Run `npm test` and `python -m pytest services/analytics/tests`; record integration scenarios against disposable Compose stack.
- [ ] Focused Git commit links this implementation to assessment 12.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
