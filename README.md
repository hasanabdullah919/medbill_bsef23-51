# MedBill M1

MedBill M1 extends the D1 claim-intake prototype with patient search and reuse, patient/policy corrections, and a searchable claim register. The working academic prototype supports:

`Sign in → choose PDF or manual entry → review/edit claim → deterministic validation → save → CMS-1500-style preview`

Published D1 application: [medbill-steel.vercel.app](https://medbill-steel.vercel.app). M1 is verified locally on a feature branch and is awaiting hosted database repair and release. See [M1 verification](docs/m1-verification.md), [delivery plan](docs/m1-plan.md), and [recorded D1 production verification](docs/production-verification.md).

## Implemented scope

- Demo biller and admin sign-in with an eight-hour signed session.
- Manual entry for patient, insurance and claim details.
- PDF upload, embedded-text/OCR extraction and mandatory human review.
- Required-field, code-format, date and amount validation with clear pass/fail results.
- PostgreSQL persistence for patients, insurance records, claims and source documents.
- CMS-1500-style printable claim preview.
- Patient directory with name/member-ID search, policy selection and repeat-claim reuse.
- Validated patient/policy corrections with stale-edit detection.
- Per-claim snapshots, including backfill of D1 claims, to preserve saved preview details after corrections.
- Server-side claim search by number or patient name, status filtering and 20-row pagination.
- Role-based access for the Biller and Admin demo roles.
- Explicit labels for later work such as payer submission, ERA/EOB, payment posting and analytics.

PDF extraction is an input convenience inside the proposed claim workflow. It does not auto-submit a claim and does not replace the user's review.

## Demo accounts

- Biller: `biller@medbill.demo`
- Admin: `admin@medbill.demo`
- Password: `D1Demo2026!` unless `DEMO_LOGIN_PASSWORD` is configured.

Use synthetic demonstration data only. Do not upload real patient information to the public demo.

## Architecture

The application uses Next.js App Router and React. Backend endpoints are Next.js Route Handlers running on Node.js. Prisma connects to Supabase PostgreSQL, and PDFs live in a private Cloudflare R2 bucket.

OCR runs in Node.js with PDF.js/pdf-parse and Tesseract.js. Text-based PDFs skip OCR. The D1 claim validator uses deterministic presence and format checks, and the biller reviews every extracted value before saving.

## Run locally

```bash
cp .env.example .env.local
# Fill the PostgreSQL, R2 and session values.
npm ci
npm run db:migrate
npm run dev
```

Use Node 24 and open [http://localhost:3000](http://localhost:3000). Supabase's transaction pooler is the runtime `DATABASE_URL`; its session pooler is `DIRECT_URL` for migrations.

## Deploy to Vercel

Import the repository at its root, select Next.js and Node 24, copy the server-side values from `.env.example` into Vercel, apply Prisma migrations, and deploy. Set a long random `SESSION_SECRET` in production.

Uploads are capped at 4 MB to fit Vercel's function request limit. R2 stores private source PDFs. All claim and document APIs except `/api/health` require a valid session.

## Verify

```bash
npm run lint
npm run build
npm test
```

The browser suite covers the D1 manual/PDF flow and M1 patient reuse, snapshot preservation after corrections, stale updates, policy ownership, malformed requests, empty search, pagination and a narrow-screen layout. Run tests against an isolated database with synthetic records.

`GET /api/health` checks PostgreSQL and R2 connectivity. Authenticated claim endpoints cover claim listing, claim creation and PDF extraction.

## Development workflow

- `main` contains the stable, published application and aligned submission documents.
- `testing` is the integration branch for changes that are not yet ready for release.
- New backlog work uses `feature/<story-id>-<short-name>` branches.
- Corrections use `fix/<issue-id>-<short-name>` branches.
- Each branch is pushed to GitHub and reviewed through a pull request before merge.
- Relevant lint, build and browser checks must pass before a change is released.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the complete branch and pull-request procedure.

## Repository contents

- `app/`, `components/`: pages, D1 workflow UI and server endpoints.
- `lib/`, `types/`: authentication, extraction, validation, repositories, storage and technical pipeline.
- `prisma/`: PostgreSQL schema and versioned migrations.
- `tests/`: browser acceptance tests with synthetic fixtures.
- `D1-FINAL/`: supporting submission material and synthetic demonstration files.

Environment files, secrets, generated Prisma code, dependencies and build artifacts are excluded from Git.

## M1 data behavior

Directory corrections affect future claims. Previously saved previews use the patient/policy snapshot captured on save. Claim-intake corrections apply to that claim only. Selecting an existing patient and policy reuses both IDs; entering a new patient creates new records. Name matches never merge patients automatically.

Apply all migrations before running M1. The M1 migration adds `Claim.patientSnapshot` and backfills existing rows. Test it on a backup or isolated database before production release. Only loopback PostgreSQL connections omit TLS; hosted connections retain certificate verification.

Current hosted database configuration returns a missing-tenant/user error. Production migration and M1 deployment have not been verified. The Next.js CLI also reports a dependency security advisory; review and upgrade before the next public release.

## Isolated verification and evidence

Point both `DATABASE_URL` and `DIRECT_URL` at your isolated PostgreSQL database before migrating or starting the application. Environment variables passed by the shell override `.env.local`. Retain the configured R2 test storage if testing PDF upload.

```bash
npm run db:migrate
npm run dev
# In a second terminal, with the local app running:
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm test
M1_TEST_DATABASE_URL=postgresql://USER@127.0.0.1:PORT/DATABASE npx tsx scripts/verify-m1-migration.ts
PLAYWRIGHT_BASE_URL=http://localhost:3000 npx tsx scripts/capture-m1.ts
```

The migration verifier only accepts a loopback database and rolls its test transaction back. Screenshot capture expects the synthetic Amina Shah PDF fixture to have been saved by the regression test. Evidence images live in `docs/m1-evidence/`.
