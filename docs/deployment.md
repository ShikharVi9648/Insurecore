# Deployment and recovery runbook

## Release path

1. Open an issue for the assessment/change and use a short-lived feature branch.
2. Require pull request review, CI, dependency/security scans, and a migration review. Protect `main`, require linear review as appropriate, and publish versioned release tags. Branch protection settings must be enabled in the GitHub repository settings by its owner.
3. Build immutable API/web/analytics images. Promote the same image digest from staging after approval. Never put credentials in image layers or workflow logs.
4. Provision managed PostgreSQL with private networking, TLS, least-privilege credentials, backups/PITR, and restricted inbound access. Provision private encrypted object storage with retention and malware scanning. Use managed secret storage and rotated keys.
5. Configure HTTPS at the ingress, secure headers, allowed origins, health probes, resource limits, logs/metrics/alerts, and least-privilege service identities. Keep PostgreSQL and Redis off public interfaces.
6. Run reviewed migrations as a one-shot release job, deploy canary/staging, run smoke checks, obtain approval, then gradually promote. Roll back application images; use forward-only reviewed migrations or a tested restore for destructive data changes.

The supplied Compose file is for local learning only: it publishes development ports and includes placeholder values. Do not deploy it directly to the public internet. Set `DEMO_MODE=false`, provide a unique high-entropy `JWT_SECRET` via a secret manager, and configure production TLS/storage/database endpoints before production mode.

## Backup and restore drill

For local assessment practice: `docker compose exec -T db pg_dump -Fc -U insurecore insurecore > backup.dump`. Restore into a new empty test database with `pg_restore --clean --if-exists -d "$RESTORE_DATABASE_URL" backup.dump`; validate row counts, indexes, constraints, and application readiness. For deployed environments, use encrypted managed backups and point-in-time recovery, restrict restore permissions, record the operator/time in an audit ticket, and schedule a documented restore drill. Back up document objects with matching retention and verify checksums. Define target RPO/RTO with the service owner before real use.

Keep deployment screenshots, image digests, workflow run links, migration results, HTTPS evidence, backup metadata, and restore validation under a private assessment evidence process. Never check secrets or real records into this repository.
