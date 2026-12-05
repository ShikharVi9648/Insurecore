# Assessment 14 - Insurance deployment

## Objective

Deploy with HTTPS, secure document storage, restricted database, encrypted backups, monitoring, and restore drills.

## Implementation map

Deployment runbook covers TLS ingress, private database, secret manager, private encrypted object store, health checks, image promotion, backup/restore, and migration rollback.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: For a real deployment, attach HTTPS/host/domain, access policy, backup metadata and tested restore. Compose is local-only and must not be exposed.
- [ ] Focused Git commit links this implementation to assessment 14.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
