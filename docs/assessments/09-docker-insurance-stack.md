# Assessment 09 - Docker insurance stack

## Objective

Containerize API, analytics, document worker/storage, PostgreSQL, Redis, and frontend with health checks and secure configuration.

## Implementation map

`docker-compose.yml`, per-service Dockerfiles, Postgres/Redis volumes, health probes, non-root application containers, and env-based secret configuration. API caches product listing in Redis with DB fallback.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Save Compose config and health status for all services; demonstrate rebuild and restart with synthetic seed. Confirm volumes retain local data.
- [ ] Focused Git commit links this implementation to assessment 09.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
