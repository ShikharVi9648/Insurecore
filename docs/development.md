# Development guide

## Run with Docker Compose

1. Copy `.env.example` to `.env`. The supplied credentials and keys are local placeholders only. If a host port is occupied, change `DB_HOST_PORT`, `API_HOST_PORT`, `WEB_HOST_PORT`, or `ANALYTICS_HOST_PORT`; when changing the API host port, also set `NEXT_PUBLIC_API_URL` to that browser-reachable URL so the web image rebuilds with the correct address. When setting a custom web host port, set `WEB_ORIGIN` to `http://localhost:<web-port>` so browser API requests pass the local CORS allowlist.
2. Run `docker compose up --build` from the repository root. PostgreSQL initializes `database/migrations/001_initial.sql`; API startup creates the synthetic demo accounts and one active demo policy.
3. Visit `http://localhost:3000`, API docs `http://localhost:4000/docs`, and analytics docs `http://localhost:8000/docs`.

Demo accounts (development only):

| Role            | Email                          | Password              |
| --------------- | ------------------------------ | --------------------- |
| Policyholder    | `policyholder@insurecore.test` | `DemoPolicyholder!26` |
| Agent           | `agent@insurecore.test`        | `DemoAgent!26`        |
| Underwriter     | `underwriter@insurecore.test`  | `DemoUnderwriter!26`  |
| Claims officer  | `claims@insurecore.test`       | `DemoClaims!26`       |
| Finance officer | `finance@insurecore.test`      | `DemoFinance!26`      |
| Administrator   | `admin@insurecore.test`        | `DemoAdmin!26`        |

Do not expose these accounts to the public internet. Production startup refuses `DEMO_MODE=true` and placeholder JWT secrets.

## Run services locally

- Use Python 3.12 or newer for the analytics service. Start PostgreSQL 16 and Redis 7, then `cp .env.example .env` and export its values into the shell.
- Apply schema: `npm run db:migrate`; create sample actors: `npm run db:seed`.
- API: `npm run dev:api` (port 4000).
- Analytics: `cd services/analytics && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`.
- Web: `npm install && npm run dev:web` (port 3000).

## Checks

From the root run `npm test`, `npm run lint`, and `npm run build`. For analytics run `python -m pytest services/analytics/tests`. `docker compose config --quiet` validates Compose syntax. Integration walkthrough: sign in as the policyholder, request a quote, issue it, submit a claim, then sign out and use claims, underwriting, and finance roles to move the claim through review and sandbox settlement. Repeat the claim request with the same idempotency key through the API to confirm replay behavior.

Useful endpoints: `GET /health/live`, `GET /health/ready`, `GET /docs`, `GET /api/products`, `POST /api/auth/login`, `POST /api/quotes`, `POST /api/policies/issue`, `POST /api/policies/{id}/endorsements`, `POST /api/endorsements/{id}/review`, `POST /api/claims`, `POST /api/claims/{id}/transition`, `POST /api/integrations/identity/verify`, `POST /api/webhooks/sandbox`, `GET /api/analytics/summary`.
