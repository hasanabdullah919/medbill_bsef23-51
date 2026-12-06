# MedBill M1 verification

Date: 6 December 2026, Asia/Karachi. Baseline: `984b6d5`; branch: `feature/m1-patient-claims`.

## Observed results

- ESLint and TypeScript passed.
- Production build passed. Next.js reports a dependency security advisory. The first invocation stopped for that reminder; the subsequent invocation completed. Security remediation is outside this feature increment and is a release prerequisite.
- All three Prisma migrations applied to isolated PostgreSQL 16.15.
- Nine Playwright tests passed: five D1 regressions and four M1 acceptance tests.
- The D1 regressions cover sign-in, manual claim persistence and preview, PDF extraction and save, rejected credentials and Admin technical access.
- M1 checks cover reuse of the same patient and insurance IDs across two claims, directory/policy updates, unchanged older claim snapshots, future intake using corrected details, stale update rejection, session protection, malformed inputs and foreign policies, empty/status searches, 390-pixel responsive layout, and stable 20+1 pagination for both registers.
- A separate rollback-only verification passed: the actual M1 SQL backfilled a legacy row with a null snapshot; changing the related patient did not change the captured name/member ID.
- Six screenshots captured from the local application using synthetic fixture data. They are evidence of local behavior, not hosted deployment.

## Environment and limits

The configured Supabase runtime and migration URLs both reject connection with a missing tenant/user error. No production migration or M1 deployment is claimed. To avoid changing the hosted database configuration, verification used an isolated PostgreSQL cluster on loopback port 55432. Only the runtime process received the local URL overrides; `.env.local` was preserved. PDF regression used the existing configured R2 storage and a synthetic fixture.

The isolated database and downloaded PostgreSQL binaries are temporary under `/tmp/medbill-m1-pg`. To resume after a restart, initialize an isolated database, migrate, seed synthetic claims through the app and rerun checks. Do not rely on temporary test data as a production backup.

## Release and academic gates

Repair/reconnect the intended hosted database, take a backup, test and apply the snapshot migration, deploy the reviewed branch, and rerun hosted checks. Verify supervisor repository access against the required account. The collaborator list includes `fydpdse-2526`, but its identity as Mr Umair Babar has not been established.

Student contributions, actual Scrum sprint execution, supervisor feedback, endorsement and final upload remain human review items. Retrospective D1 Jira entries do not establish past sprint dates. No whole-product completion percentage or payer acceptance is claimed.

## Jira and review handover

M1 epic [SCRUM-27](https://medbill-bsef23-51.atlassian.net/browse/SCRUM-27) is In Progress. Nine child records were created on 6 December: PAT-02/SCRUM-28, PAT-03/SCRUM-29, CLM-02/SCRUM-30 and baseline planning/SCRUM-36 are Done for their stated local criteria. Hosted QA/SCRUM-31, repository/Scrum review/SCRUM-32, report/presentation review/SCRUM-33, supervisor endorsement/SCRUM-34 and final submission/SCRUM-35 remain To Do. The epic displays 4/9 items Done (44%); this is an unweighted delivery-task count, not whole-product completion.

[Draft PR #2](https://github.com/hasanabdullah919/medbill_bsef23-51/pull/2) targets `main` to isolate the M1 diff, because `testing` predates the completed D1 runtime. This exception avoids mixing old D1 commits into the feature review. No branch merge has been performed. Presentation/report drafts are included in `M1-FINAL/` after the documentation handover commit.

## Deliverable review, 6 December 2026

The eight-page report was checked against the official template and rendered page by page. Page numbering and contents references were corrected. Unrelated inherited author metadata and stale document statistics were removed. The 12-slide presentation was checked visually and passed package, layout, font and import checks; its notes now provide presenter narration and source references. The separate two-page explanation notes distinguish the D1 baseline, M1 additions, pending release work and D2 backlog. No new runtime changes or additional test results are claimed by this editorial update.
