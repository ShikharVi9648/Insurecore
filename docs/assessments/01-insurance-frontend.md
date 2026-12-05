# Assessment 01 - Insurance frontend

## Objective

Build the policyholder portal, agent quote workflow, underwriter dashboard, claims review, document upload, and administrator reporting.

## Implementation map

Next.js App Router, React, TypeScript, Tailwind, accessible responsive portal in `apps/web/app/page.tsx`; screens call authenticated APIs for quotes, policies, claims, analytics, and admin summaries.

## Acceptance and evidence checklist

- [ ] Starts using documented setup; configuration uses environment variables and contains no secrets.
- [ ] Main success path, invalid input, authorization/boundary, and failure behavior are covered by automated checks.
- [ ] Design, assumptions, limitations, and test results are documented.
- [ ] Evidence captured: Capture signed-in views for policyholder, claims officer, and administrator. Demonstrate responsive navigation, quote issue, claim submission, upload, and role differences.
- [ ] Focused Git commit links this implementation to assessment 01.

## Evidence record

- Test command/result: See [local verification record](../evidence/local-verification.md)
- Screenshot, API collection, CI run, logs, or demo: pending capture
- Known limitations: see `docs/security.md` and `docs/deployment.md`; third-party services remain synthetic sandboxes.
