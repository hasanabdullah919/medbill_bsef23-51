# MedBill M1 delivery plan

Prepared 6 December 2026 (Asia/Karachi). Official result submission date: 11 December 2026.

## Requirements and baseline

Use the university M1 guideline, Form11.5 progress-report template, evaluation form and the reviewed 14 November email. The report must fit 8–10 pages, distinguish new work from D1, show reliable working features, repository activity and Scrum evidence, and include risks and remaining dates. Supervisor endorsement precedes the final report upload. No cutoff time was specified in the reviewed email.

Baseline: Next.js D1 application at `984b6d5`. D1 already implements demo sign-in, manual/PDF intake, human review, format validation, PostgreSQL persistence and CMS-style preview. Existing Jira D1 records are retrospective, not evidence of historical sprint activity.

## Delivery sequence

| Work | Acceptance | Target |
| --- | --- | --- |
| PAT-02: patient search/reuse | Search names or member IDs across the database, choose an existing policy, create repeat claims without inserting duplicate patient/policy records | 8 Dec |
| PAT-03: patient/policy editing | Validate input and policy ownership, reject stale edits, preserve saved claim details through snapshots | 8 Dec |
| CLM-02: claim search | Search number or patient, filter supported status, paginate all matching records, clear empty/loading/error states | 8 Dec |
| QA-M1-01 | Run lint, type checks, build and browser/API tests; recheck existing manual/PDF flow | 9 Dec |
| DOC-M1-01/02 | Update README, branch/commit evidence, progress report, screenshots and actual backlog outcomes | 9 Dec |
| Professor presentation | Editable deck with D1 comparison, architecture, feature walkthrough, checks, risks, demo sequence and speaking notes | 9 Dec |
| DOC-M1-03 | Human supervisor demo, real contribution review, feedback and endorsement | 10 Dec |
| DOC-M1-04 | Upload endorsed PDF to official form and retain confirmation | 11 Dec |

## UI decisions

Use three clear destinations: New claim, Patients, Claims. Reuse the established typography and blue palette. Keep editing behind a selected record, omit irrelevant future modules from the home screen, use a compact step indicator only within intake, and provide keyboard focus, visible labels and responsive layouts. Show synthetic-data scope once. Use real data and observable results rather than decorative metrics.

## Data decisions

Persist patient and insurance relationships and a separate patient/policy snapshot per claim. Backfill old claims before enabling directory edits. Directory corrections affect future claims; old previews keep their captured details. Fields edited during claim intake change only that claim's snapshot. Use a transaction for related writes and optimistic timestamps for directory edits. Do not infer patient identity automatically from a name.

## Evidence rules

Record only checks actually run. Keep hosted and isolated local verification separate. Do not invent historical sprint execution, endorsement, individual student contributions, completion percentages or collaborator access. Keep external release/submission pending until prerequisites are satisfied.
