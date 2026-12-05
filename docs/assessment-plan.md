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

Each assessment has its own implementation map and evidence checklist in [`docs/assessments/`](assessments/). The implementation, local automated checks, and Compose smoke evidence are recorded in `docs/evidence/local-verification.md`; screenshots/demo recording, live deployment evidence, and GitHub repository settings still need the learner's account and hosting environment.

| #   | Assessment                                                             | Implementation                     | Tests                                                     | Docs/evidence                                                           |
| --- | ---------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- |
| 01  | [Frontend](assessments/01-insurance-frontend.md)                       | Implemented                        | Role capability tests passed                              | Browser dashboard verified; screenshots/demo recording pending          |
| 02  | [Backend APIs](assessments/02-insurance-backend-apis.md)               | Implemented                        | API domain/integration tests and workflow smoke passed    | Swagger UI and Postman collection included                              |
| 03  | [Database](assessments/03-insurance-database.md)                       | Implemented                        | Versioned migrations applied in Compose                   | ER diagram/evaluator evidence capture pending                           |
| 04  | [Access security](assessments/04-insurance-access-security.md)         | Implemented                        | Role-based synthetic flow passed                          | Additional denial screenshots pending                                   |
| 05  | [Premium engine](assessments/05-python-premium-engine.md)              | Implemented                        | Decimal/boundary tests passed                             | Calculation output documented in service docs                           |
| 06  | [Claims analytics](assessments/06-fastapi-claims-analytics.md)         | Implemented                        | FastAPI analytics tests passed                            | Local synthetic summary verified                                        |
| 07  | [Claims workflow](assessments/07-claims-workflow-engine.md)            | Implemented                        | State tests and end-to-end claim workflow passed          | Duplicate settlement replay verified                                    |
| 08  | [Integrations](assessments/08-insurance-integrations.md)               | Implemented with mocks             | Adapter tests passed                                      | Identity, signed webhook, and private document upload/download verified |
| 09  | [Docker stack](assessments/09-docker-insurance-stack.md)               | Implemented                        | Compose config and image builds passed                    | Local services reported healthy                                         |
| 10  | [Git governance](assessments/10-git-change-governance.md)              | Templates included                 | GitHub settings require owner action                      | Branch protection evidence pending                                      |
| 11  | [CI/CD](assessments/11-insurance-ci-cd.md)                             | Workflows included                 | Local checks pass; GitHub run awaits remote               | Staging/release evidence pending                                        |
| 12  | [Claims and policy tests](assessments/12-claims-policy-testing.md)     | Test suites included               | Node and Python suites passed                             | Concurrent DB stress evidence pending                                   |
| 13  | [API documentation](assessments/13-insurance-api-documentation.md)     | Swagger UI and collection included | API docs endpoint returned 200                            | Reviewer-specific contract feedback pending                             |
| 14  | [Deployment](assessments/14-insurance-deployment.md)                   | Runbook included                   | Local deployment passed; hosted deployment needs provider | HTTPS/live evidence pending                                             |
| 15  | [Incident simulation](assessments/15-insurance-incident-simulation.md) | Scenario runbook included          | Settlement replay and invalid-transition tests passed     | Full tabletop recording pending                                         |

Update this table per assessment as work is delivered.
