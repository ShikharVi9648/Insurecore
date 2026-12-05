# InsureCore

InsureCore is an educational insurance platform built with synthetic data. It brings policyholder, agent, underwriting, claims, finance, and administrator workflows together behind a secure, auditable API.

## Assessment roadmap

All 15 assessments belong to this platform. Implement each as a traceable module or engineering capability in this repository, and record its design, run instructions, tests, and evidence in `docs/assessments/`.

| #   | Assessment                            | Main outcome                                                                                                             | Status      |
| --- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------- |
| 01  | Insurance frontend                    | Policyholder portal, agent quote workflow, underwriter dashboard, claims review, document upload, admin reporting        | Implemented |
| 02  | Insurance backend APIs                | Quotes, policy issue, renewal, endorsement, claims, evidence, assessment, appeal, settlement APIs                        | Implemented |
| 03  | Insurance database                    | Products, coverage, policies, premiums, insured parties, claims, documents, decisions, payments, immutable audit history | Implemented |
| 04  | Insurance access security             | Role and record-level access, secure document permissions, sensitive-field handling, traceable approvals                 | Implemented |
| 05  | Python premium and eligibility engine | Versioned premium, deductible, coverage, eligibility, and claim calculations using Decimal                               | Implemented |
| 06  | FastAPI claims analytics              | Synthetic claim volumes, processing time, anomaly indicators, and risk reports; no automatic real underwriting decisions | Implemented |
| 07  | Claims workflow engine                | Claim submission, completeness checks, review assignment, approval/rejection, appeal, settlement, idempotent transitions | Implemented |
| 08  | Insurance integrations                | Payment sandbox, object storage, identity verification mock, email/SMS sandbox, signatures, retries                      | Implemented |
| 09  | Docker insurance stack                | Containerized API, analytics, document worker, PostgreSQL, Redis, frontend, health checks, secure config                 | Implemented |
| 10  | Git change governance                 | Reviewed rating/eligibility changes, protected branches, migration review, issue traceability, release tags              | Implemented |
| 11  | Insurance CI/CD                       | Calculation/API tests, security and dependency scans, image builds, staging, approval-controlled release                 | Implemented |
| 12  | Claims and policy testing             | Expiry, coverage, duplicate claims, concurrent approvals, payout idempotency, documentation authorization                | Implemented |
| 13  | Insurance API documentation           | Quote, policy, endorsement, claim, assessment, appeal, settlement, webhook contracts                                     | Implemented |
| 14  | Insurance deployment                  | HTTPS, secure document storage, restricted DB access, encrypted backups, audit monitoring, restore drills                | Implemented |
| 15  | Insurance incident simulation         | Duplicate settlement, incorrect premium, missing evidence, unauthorized document access, failed claim workflow           | Implemented |

## Intended architecture

- **Web:** React, Next.js App Router, TypeScript, Tailwind CSS, Material UI
- **API:** Node.js, Express.js, REST APIs
- **Domain analytics:** Python 3, FastAPI
- **Data:** PostgreSQL; Redis for caching and jobs where appropriate
- **Operations:** Docker Compose locally; GitHub Actions for CI/CD

PostgreSQL is the source of record. Express owns core insurance workflows; FastAPI owns bounded analytics and calculation responsibilities. Keep authoritative data ownership explicit and communicate through documented APIs/events rather than duplicating records.

## Safety and scope

This is an educational assessment. Use synthetic customers, policies, claims, and credentials only. Payment, identity verification, email/SMS, and document storage integrations must use sandboxes or mocks. No real insurance, medical, payment, or identity data; no real underwriting decisions.

## Quick start

Requirements: Docker Desktop with Compose and Node.js 20.9+ and Python 3.12+ (for local development). Copy `.env.example` to `.env`, then run:

```sh
docker compose up --build
```

Open the portal at <http://localhost:3000>, API docs at <http://localhost:4000/docs>, and analytics docs at <http://localhost:8000/docs>. The local-only demo accounts and synthetic records are documented in [`docs/development.md`](docs/development.md). Never use those credentials or data outside a local sandbox.

For local code development without containers, use the instructions in [`docs/development.md`](docs/development.md). Run the automated suites with `npm test` and `python -m pytest services/analytics/tests`.

Formatting and type checks: `npm run format:check` and `npm run lint`. The GitHub Actions workflow also audits Node/Python dependencies and builds each service image.

## Documentation

- [`docs/assessment-plan.md`](docs/assessment-plan.md): mapping from all 15 rubric items to implementation and evidence.
- [`docs/architecture.md`](docs/architecture.md): service boundaries, data ownership, and flows.
- [`docs/development.md`](docs/development.md): setup, seed data, commands, and demo users.
- [`docs/security.md`](docs/security.md): threat model and secure configuration.
- [`docs/deployment.md`](docs/deployment.md): HTTPS deployment, backups, restore, and release controls.
- [`docs/incident-simulation.md`](docs/incident-simulation.md): reproducible tabletop and regression scenarios.

All records are synthetic; payment, identity verification, notifications, and object storage use local sandboxes/mocks. No live underwriting or payment decisions are made.
