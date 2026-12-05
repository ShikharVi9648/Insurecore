# Local verification record

Run date: 2026-12-06. This evidence was produced against synthetic records in a disposable local Docker Compose stack. The repository has no GitHub remote, so a GitHub Actions run, protected-branch setting, live URL, and hosted HTTPS/deployment evidence are not available yet.

## Automated checks

- `npm run format:check` - passed.
- `npm run lint` - passed (TypeScript checks for API and web workspaces).
- `npm test` - passed: 6 API/domain/integration adapter tests and 2 web role capability tests.
- `npm run build` - passed: TypeScript API build and optimized Next.js 16.5.0 Webpack production build.
- `python -m pytest -q` - passed: 4 FastAPI/premium/analytics tests on Python 3.12.
- `docker compose config --quiet` - passed.
- `npm audit --audit-level=moderate` - passed with 0 reported vulnerabilities.
- `pip-audit -r services/analytics/requirements.txt` - passed with no known vulnerabilities in a disposable Python 3.12 container.
- Compose images for API, web, and analytics built; database, Redis, analytics, and API reported healthy. Web returned HTTP 200.

## Synthetic end-to-end checks

- Policyholder login, product lookup, quote calculation, and policy issue succeeded.
- Claim submission, claims-officer review, approval, finance settlement, and repeat settlement with the same idempotency key succeeded; replay returned the existing settlement.
- Policy endorsement request and underwriter approval succeeded.
- Synthetic identity sandbox returned a result; signed webhook accepted once and marked the repeat as an idempotent replay.
- Synthetic PDF evidence uploaded to private mounted storage and downloaded by its owner.
- FastAPI analytics summary and Express Swagger UI returned HTTP 200.
- Browser sign-in reached the policyholder dashboard and loaded account data after configuring the local CORS origin.

Host ports used for this local run were 13000 (web), 14000 (API), 15432 (PostgreSQL), and 18000 (analytics), because default ports on the machine were already in use. See `docs/development.md` for port overrides.

## Evidence still requiring the learner's GitHub/hosting account

- GitHub Actions run and code-review/branch-protection screenshots.
- Hosted URL, HTTPS/TLS configuration, staging approval, image digest release, backup metadata, and restore drill against the chosen hosting provider.
- Live demo recording/screenshots for each role and reviewer-specific changes requested during the assessment.
