# Assessment 11 - Insurance CI/CD

## Objective

Automate calculation/API tests, security/dependency scans, image builds, staging, and approval-controlled release.

## Implementation map

GitHub Actions runs Node/Python suites, TS checks, app builds, and Compose validation. Release procedure documents immutable images and staging approvals.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Capture successful workflow run, dependency/security scan output, build digests, staging approval, and promotion record. Configure repository environments/secrets in GitHub.
- [ ] Focused Git commit links this implementation to assessment 11.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
