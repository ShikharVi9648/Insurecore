# Assessment 04 - Insurance access security

## Objective

Enforce roles, record-level access, secure document permissions, sensitive-field handling, and traceable approvals.

## Implementation map

bcrypt/JWT auth, role middleware, policyholder party scope, claim/document ownership checks, private random-key document storage, rate-limited login, redacted logs, and audit/decision records.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Demonstrate unauthorized role and cross-policyholder document denial; inspect safe 404/403 responses and audit entries.
- [ ] Focused Git commit links this implementation to assessment 04.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
