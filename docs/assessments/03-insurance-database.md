# Assessment 03 - Insurance database

## Objective

Model products, coverage, policies, premiums, parties, claims, documents, decisions, payments, and immutable audit history.

## Implementation map

PostgreSQL migration `database/migrations/001_initial.sql`: FK/check/unique constraints, indexes, claim/payment idempotency, version fields, audit immutability trigger, and transactional outbox.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Record migration run and schema/ER diagram. Verify constraints, audit immutability, duplicate-key behavior, and concurrent claim version behavior.
- [ ] Focused Git commit links this implementation to assessment 03.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
