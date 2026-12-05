# Architecture and service boundaries

```text
Browser (Next.js + TypeScript + Tailwind)
   | short-lived bearer token; HTTPS in deployed environments
   v
Express API (authorization, transactions, audit, workflow, documents)
   | PostgreSQL source of record     | Redis (reserved for cache/job coordination)
   v                                 v
PostgreSQL 16                    Async/outbox boundary
   |
FastAPI calculation + descriptive synthetic analytics service
```

The Express service owns users, parties, products, quotes, policies, claims, documents metadata, decisions, payments, and audit history. PostgreSQL constraints and transactions enforce uniqueness, state changes, payout bounds, and idempotency. The API is the only writer. FastAPI is stateless and owns the versioned educational premium formula and descriptive indicators; it does not access customer tables or make underwriting decisions. Browser-side validation improves usability, while all business rules and access checks run on the server.

Authentication uses bcrypt password hashes and short-lived signed JWT sessions. Roles map to policyholder, agent, underwriter, claims officer, finance officer, and administrator. Policyholders are scoped to their insured party; role guards protect privileged operations. Request IDs are logged and attached to audit events. Documents are stored outside the public web root, assigned random storage keys, size/type constrained, and authorized on download. In a real deployment, replace local storage with encrypted private object storage and malware scanning.

Quote flow: browser -> Express validates party and product -> FastAPI calculates with Decimal and a rule version -> Express stores quote and audit event. Policy issue locks the quote row and atomically marks it accepted while creating a policy. Claim flow locks the claim row, checks expected version and legal transition, writes decision/audit/outbox records in one transaction, and uses a unique idempotency key for submission and settlement. Sandbox settlement records a mock successful payment reference; it never calls a payment processor.

The outbox table is the seam for reliable asynchronous notification/webhook work. Demo notifications and identity checks remain sandbox placeholders. The current demo is a single-instance learning stack; production requires an outbox worker, real secrets management, distributed rate limits, storage scanning, operational alerting, and a reviewed privacy/compliance design.
