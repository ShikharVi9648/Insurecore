# Assessment 15 - Insurance incident simulation

## Objective

Investigate duplicate settlement, incorrect premium, missing evidence, unauthorized access, and failed workflow.

## Implementation map

`docs/incident-simulation.md` gives safe synthetic reproduction, expected controls, recovery notes, and regression evidence per scenario.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Execute only in disposable local Compose; record request IDs/logs/root cause/fix and link regression tests. No real data or shared environment.
- [ ] Focused Git commit links this implementation to assessment 15.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
