# Assessment 10 - Git change governance

## Objective

Require review for rating/eligibility changes, protected branches, migration review, issue traceability, and release tags.

## Implementation map

PR template maps assessment/issues and asks for test evidence and migration/safety review. CODEOWNERS identifies code areas. CI runs on main pushes and PRs.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Enable branch protection and required reviewers in repository settings; record setting screenshot, link a change to issue, review a migration, and create a release tag.
- [ ] Focused Git commit links this implementation to assessment 10.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
