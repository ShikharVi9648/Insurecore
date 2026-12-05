# Assessment 07 - Claims workflow engine

## Objective

Implement submission, completeness, review assignment, approval/rejection, appeal, settlement, and idempotent transitions.

## Implementation map

State machine in `apps/api/src/domain/claims.ts`; database row lock, optimistic version, policy coverage check, unique submission/payment keys, decisions, and outbox events.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Capture each valid transition and invalid/stale transition. Verify one settlement for repeated idempotency key and amount never exceeds covered amount.
- [ ] Focused Git commit links this implementation to assessment 07.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
