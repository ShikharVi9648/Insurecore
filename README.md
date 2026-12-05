# InsureCore

InsureCore is an educational insurance platform built with synthetic data. It brings policyholder, agent, underwriting, claims, finance, and administrator workflows together behind a secure, auditable API.

## Assessment roadmap

All 15 assessments belong to this platform. Implement each as a traceable module or engineering capability in this repository, and record its design, run instructions, tests, and evidence in `docs/assessments/`.

| # | Assessment | Main outcome | Status |
|---|---|---|---|
| 01 | Insurance frontend | Policyholder portal, agent quote workflow, underwriter dashboard, claims review, document upload, admin reporting | Planned |
| 02 | Insurance backend APIs | Quotes, policy issue, renewal, endorsement, claims, evidence, assessment, appeal, settlement APIs | Planned |
| 03 | Insurance database | Products, coverage, policies, premiums, insured parties, claims, documents, decisions, payments, immutable audit history | Planned |
| 04 | Insurance access security | Role and record-level access, secure document permissions, sensitive-field handling, traceable approvals | Planned |
| 05 | Python premium and eligibility engine | Versioned premium, deductible, coverage, eligibility, and claim calculations using Decimal | Planned |
| 06 | FastAPI claims analytics | Synthetic claim volumes, processing time, anomaly indicators, and risk reports; no automatic real underwriting decisions | Planned |
| 07 | Claims workflow engine | Claim submission, completeness checks, review assignment, approval/rejection, appeal, settlement, idempotent transitions | Planned |
| 08 | Insurance integrations | Payment sandbox, object storage, identity verification mock, email/SMS sandbox, signatures, retries | Planned |
| 09 | Docker insurance stack | Containerized API, analytics, document worker, PostgreSQL, Redis, frontend, health checks, secure config | Planned |
| 10 | Git change governance | Reviewed rating/eligibility changes, protected branches, migration review, issue traceability, release tags | Planned |
| 11 | Insurance CI/CD | Calculation/API tests, security and dependency scans, image builds, staging, approval-controlled release | Planned |
| 12 | Claims and policy testing | Expiry, coverage, duplicate claims, concurrent approvals, payout idempotency, documentation authorization | Planned |
| 13 | Insurance API documentation | Quote, policy, endorsement, claim, assessment, appeal, settlement, webhook contracts | Planned |
| 14 | Insurance deployment | HTTPS, secure document storage, restricted DB access, encrypted backups, audit monitoring, restore drills | Planned |
| 15 | Insurance incident simulation | Duplicate settlement, incorrect premium, missing evidence, unauthorized document access, failed claim workflow | Planned |

## Intended architecture

- **Web:** React, Next.js App Router, TypeScript, Tailwind CSS, Material UI
- **API:** Node.js, Express.js, REST APIs
- **Domain analytics:** Python 3, FastAPI
- **Data:** PostgreSQL; Redis for caching and jobs where appropriate
- **Operations:** Docker Compose locally; GitHub Actions for CI/CD

PostgreSQL is the source of record. Express owns core insurance workflows; FastAPI owns bounded analytics and calculation responsibilities. Keep authoritative data ownership explicit and communicate through documented APIs/events rather than duplicating records.

## Safety and scope

This is an educational assessment. Use synthetic customers, policies, claims, and credentials only. Payment, identity verification, email/SMS, and document storage integrations must use sandboxes or mocks. No real insurance, medical, payment, or identity data; no real underwriting decisions.

## Getting started

The implementation is being built incrementally. See [`docs/assessment-plan.md`](docs/assessment-plan.md) for the acceptance checklist and suggested sequence. Each assessment should have a focused change, automated tests, and a short demo/evidence note. Do not commit secrets; start from `.env.example` once runtime configuration is added.
