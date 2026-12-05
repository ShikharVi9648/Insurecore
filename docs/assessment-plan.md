# Assessment plan

The source brief requires all 15 assessments. This tracker turns its repeated learner checklist into a repository workflow: implement the feature, document it, test success and failure cases, and capture evidence before marking it complete.

## Repository workflow

For each assessment:

1. Create or update the relevant module with clear names and boundaries.
2. Validate inputs and authorization on the server; return safe errors without stack traces or sensitive data.
3. Add automated tests for the main path, invalid input, authorization/boundary behavior, and at least one failure path. Consider concurrency, duplicate events, transactions, and idempotency where relevant.
4. Add `docs/assessments/NN-<slug>.md` with setup, design, usage, limitations, test results, and evidence links.
5. Run the documented commands and capture a test/CI result plus an appropriate screenshot, API collection, logs, demo, or deployment evidence.
6. Commit the assessment as a focused, reviewable change. Keep secrets and real personal/financial data out of the repository.

## Suggested implementation order

The assessment numbers remain the submission order. Dependencies suggest implementing the foundations first: database and API contracts (03, 02), access control (04), then calculations and claims workflows (05, 07), integrations (08), analytics (06), frontend (01), and packaging/governance/testing/docs/deployment/incident exercises (09-15). Keep each change traceable to its assessment number.

## Acceptance baseline for every assessment

- Runnable from documented setup instructions.
- Behavior is enforced in the backend/service, not only simulated in the UI.
- Relevant automated tests and captured results are included.
- Invalid input and foreseeable failures return useful, safe errors.
- Design choices, assumptions, and known limitations are documented.
- Meaningful commit history, no secrets, and synthetic data only.

## Progress

| # | Assessment | Implementation | Tests | Docs/evidence |
|---|---|---|---|---|
| 01-15 | See roadmap in root README | Not started | Not started | Not started |

Update this table per assessment as work is delivered.
