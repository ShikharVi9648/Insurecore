# Assessment 08 - Insurance integrations

## Objective

Integrate payment sandbox, object storage, identity mock, email/SMS sandbox, signatures, and retry validation.

## Implementation map

Adapters in `apps/api/src/integrations/sandbox.ts`: deterministic fake payment, synthetic identity, notification sink, HMAC-SHA256 signature verification, bounded exponential retry, and UUID storage keys. Documents use private local volume.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Show sandbox-only identifiers, signature valid/invalid cases, transient retry sequence, storage upload/download permissions. Replace local adapters only after formal review.
- [ ] Focused Git commit links this implementation to assessment 08.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
