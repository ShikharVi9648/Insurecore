# Security notes

## Controls implemented

- Helmet security headers, restricted CORS origins, JSON body size limit, and rate-limited login.
- Server-side JWT authentication and role checks; policyholder queries scope records to the signed-in insured party.
- bcrypt password hashes; 30-minute access tokens; secrets are read from environment and never checked in.
- Zod request schemas, parameterized SQL, generic client errors, safe database error mapping, and Pino redaction.
- PostgreSQL foreign keys, checks, unique idempotency keys, row locks, optimistic claim versions, transactions, indexes, and immutable audit rows.
- Local document type/size allowlist, random names, private directory permissions, path-safe downloads, and record-level access checks.
- Production guard prevents demo seed mode and known placeholder signing keys.

## Threats and remaining work

The browser stores a short-lived token in sessionStorage for this educational demo; an XSS vulnerability could read it. Use a same-site, secure, HttpOnly cookie or an identity provider for production, plus a strict content security policy. Document MIME checks are not malware scanning and local filesystem storage is not a production document vault. The payment adapter is synthetic and has no real funds movement. Rate limiting is process-local. The outbox is persisted but requires a separately operated worker/retry policy before production. Add MFA, account lockout/monitoring, secrets manager, key rotation, dependency/SAST/DAST review, object-store encryption, retention controls, and jurisdiction-specific legal/privacy/security review before any real data or deployment.

Never use personal, medical, financial, insurance claim, payment credential, or identity data in this project. Only synthetic examples belong in the repository.
