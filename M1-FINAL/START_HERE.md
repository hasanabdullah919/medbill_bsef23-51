# MedBill M1 review package

Prepared 6 December 2026. This package contains locally verified M1 implementation evidence and supervisor review drafts.

- `MedBill_M1_Professor_Presentation.pptx`: 12 editable slides with speaking notes and sources on every slide. Use PowerPoint Presenter View to read the notes.
- `MedBill_D1_M1_Explanation_Notes.pdf`: two-page companion summary of D1, M1, remaining work and a short explanation to practise.
- `MedBill_D1_M1_Explanation_Notes.docx`: editable version of the companion notes.
- `MedBill_M1_Progress_Report.docx`: editable eight-page report based on the official Form11.5 template.
- `MedBill_M1_Progress_Report.pdf`: matching eight-page PDF for review. Obtain supervisor endorsement before final submission.

Jira milestone: https://medbill-bsef23-51.atlassian.net/browse/SCRUM-27 (4/9 delivery items Done; five release/review tasks remain open).

Implementation and source: https://github.com/hasanabdullah919/medbill_bsef23-51/pull/2 (draft).

## Demonstration sequence

1. Explain D1: sign-in, manual/PDF intake, review, validation, save and preview already existed.
2. Open Patients, search a synthetic patient and select a policy.
3. Use patient for claim, fill a service, validate and save. Explain that the new claim reuses the existing patient/policy IDs.
4. Open Patients again, correct a synthetic directory field and save.
5. Search Claims for the older claim. Open it and explain that its snapshot preserves the original patient/policy details.
6. Start another claim with that patient to demonstrate the corrected directory values.
7. Show claim-number search, a status filter, and the empty-result state.
8. Present actual checks: nine Playwright tests, lint, type check, build and migration/backfill verification passed locally.

## Be ready to explain

- **Why snapshots?** A directory correction should not silently change what an older claim preview shows.
- **Why transactions?** Patient and policy corrections must either both succeed or both roll back.
- **Why timestamps?** A stale browser form should not overwrite another user's newer correction.
- **Why server search?** The register must search all matching rows, including results beyond the first page.
- **What does validated mean?** Required technical checks passed. It does not establish insurer acceptance.
- **What remains?** Hosted release, actual supervisor endorsement and submission, plus D2 user/payment/reporting/integration work.

## Current release limitation

The configured Supabase tenant/user cannot be found. M1 uses an isolated local PostgreSQL database for verification. No production migration, M1 deployment or final submission is claimed. Review the Next.js dependency advisory before public release.

Repository access includes `fydpdse-2526`; confirm which account belongs to the supervisor. Each student should describe their real contribution. Do not use the retrospective D1 records as proof of historical sprint activity.

The delivery plan and full verification record are in `medbill-nextjs/docs/m1-plan.md` and `medbill-nextjs/docs/m1-verification.md`. The local app is available at http://localhost:3000 while its process and temporary database are running.
