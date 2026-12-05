# Assessment 13 - Insurance API documentation

## Objective

Document quote, policy, endorsement, claim, assessment, appeal, settlement, and webhook contracts.

## Implementation map

Swagger UI served at `/docs`; root README and development guide document endpoints and role-aware walkthroughs.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Export OpenAPI JSON, include a Postman collection or curl snippets, and verify request/response and error examples for each route.
- [ ] Focused Git commit links this implementation to assessment 13.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
