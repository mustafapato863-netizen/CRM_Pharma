# Setup Plan: CRM_Pharma

## Goal

Install the project dependencies, configure the existing `.env` for the new database, run the repository's supported database setup, and verify the application starts successfully.

## Phases

- [completed] Inspect repository stack, scripts, environment template, and database tooling
- [completed] Validate `.env` without exposing secrets and install dependencies
- [completed] Apply migrations and seed data using the project's documented scripts
- [completed] Run checks/build and verify the development server configuration
- [completed] Upgrade Node/npm to the versions declared by the project
- [completed] Install and verify recommended global production tooling
- [completed] Re-run project checks under the upgraded runtime
- [completed] Define audit scope, server lifecycle, and test-data safety
- [completed] Run backend/database health and automated test suites
- [completed] Run authenticated frontend route and critical workflow checks
- [completed] Run responsive, RTL, accessibility, visual, console, and network checks
- [completed] Consolidate findings and report defects with severity and evidence

## Errors Encountered

| Error | Attempt | Resolution |
|---|---:|---|
| `npm ci` rejected the lockfile as out of sync and reported Node/npm engine warnings | 1 | Inspect Node version manager availability; then update the lockfile with a targeted install workflow |
| Clean dependency install timed out after 303 seconds | 2 | Inspect partial install state; use a bounded install without lifecycle scripts if necessary |
| `prisma db seed` reported no seed command configured | 1 | Wire the existing `prisma/seed.ts` into Prisma config and install `tsx` as a development dependency |
| Seed failed because `src/lib/prisma.ts` imports undeclared package `server-only` | 1 | Inspect the Prisma singleton and dependency manifest; add the missing runtime dependency if it is intentionally required |
| Seed still failed because `server-only` intentionally throws outside Next.js | 2 | Make the seed entrypoint use its own Prisma adapter/pool instead of importing the app-only singleton |
| Integration tests could not see `DATABASE_URL` because Vitest setup did not load dotenv | 1 | Load the repository `.env` in Vitest setup and rerun integration tests |

## Current Upgrade Errors

| Error | Attempt | Resolution |
|---|---:|---|
| None yet |  |  |
| Winget installation of Node LTS timed out after 184 seconds | 1 | Inspect installer/process state and use an alternative package source or installation method |
| The timed-out Winget/MSI processes remained active without changing Node | 2 | Stop only the installer processes started for this task, then retry with an explicit user-scope installation mode |
| The MSI process could not be stopped due to Windows Installer access protection | 3 | Use the official Node.js ZIP distribution in the user-local directory and prepend it to the user PATH |
| Temporary ZIP cleanup was blocked by the shell policy | 1 | Leave the explicitly named archive in the OS temp directory; it is outside the project and harmless |
| Playwright E2E tests could not launch because Chromium was missing | 1 | Install the project browser with `npx playwright install chromium`, then rerun E2E |
| Python Playwright was not installed for the visual audit harness | 1 | Install the Python Playwright package and its Chromium runtime |
| `with_server.py` reported port 3120 ready but the production server refused the browser connection | 1 | Use a foreground production server cell and run the audit harness separately |
| MUI v7 rejected `TextField.inputProps` during typecheck | 1 | Use the supported `slotProps.htmlInput` API for accessible names |
| Focused browser verifier assumed a responsive table node always existed and timed out when it was absent | 1 | Make the verifier treat an absent mobile table as a valid responsive state and record the card section instead |
| Assistant E2E expected `aria-expanded="false"`, but the boolean false attribute was omitted by the rendered MUI control | 1 | Emit explicit string values for the expanded state |
| Playwright production E2E was explicitly pointed at unbuilt `.next-e2e` output | 1 | Use the verified `.next` build via `PLAYWRIGHT_DIST_DIR=.next` |

## Decisions

- Preserve the user's existing `.env`; only make targeted changes if the project clearly requires them.
- Do not print secret values or commit environment files.
- Rename the existing `env` file to `.env` so the repository's dotenv configuration can load it.
- Register the existing seed entrypoint with Prisma and use a project-local `tsx` runner.
- Keep the standalone seed process independent from Next.js's `server-only` module boundary.
- Load `.env` for Vitest integration tests so their database-backed Prisma imports receive the same local configuration as Prisma/Next.
- Prefer the project-declared Node 24.15.x and npm 11.12.x; install PM2 only if it is not already available.
- Preserve all pre-existing user PATH entries when adding the user-local Node installation.
- Treat this as a read-only audit; do not change application code or database data unless the user explicitly asks for fixes.
- Use the existing local seeded database and admin account for authenticated checks; avoid destructive seed/reset operations.
- Treat rapid-navigation `net::ERR_ABORTED` requests for Next.js RSC prefetches as harness noise unless a page error or non-2xx document/API response accompanies them.
- Classify DOM-only accessibility/touch-target flags as findings for remediation or axe/manual verification; the scanner does not replace semantic-label inspection.

## Enhancement Plan

- [completed] Inspect shared navigation, data-table, form-control, and responsive styling patterns
- [completed] Fix the broken platform breadcrumb and improve shared control accessibility/touch targets
- [completed] Improve mobile table readability without introducing page-level horizontal overflow
- [completed] Run lint, typecheck, unit/integration tests, production build, E2E, and focused visual checks
- [completed] Record the implemented changes and any remaining production-readiness work

## AI Assistant Enhancement

- [completed] Add accessible dialog semantics, focus management, keyboard dismissal, and labeled composer behavior
- [completed] Add focused assistant interaction coverage and rerun the full verification suite
- [completed] Document the remaining API-key handling/security decision

## Enhancement Decisions

- Start with shared components and the audited high-impact defects so improvements propagate across routes.
- Keep the enhancement pass non-destructive: do not reset or reseed the database.
- Preserve the existing visual language; use semantic labels, logical responsive layout, and existing MUI patterns rather than introducing a new component system.

## Local AI Knowledge Enhancement

- [completed] Inspect assistant action flow, Prisma models, permissions, and existing FAQ/tracking data
- [completed] Build a permission-safe local CRM knowledge service with fast intent routing and bounded database queries
- [completed] Feed local answers/context through the assistant action without exposing database credentials or client secrets
- [completed] Add tests for inventory, expiry, product, party, movement, and fallback behavior
- [completed] Run full checks and document the remaining external-provider security decision

## Local AI Verification

- [completed] Run full checks and document the remaining external-provider security decision

## Full App Rating Refresh

- [completed] Inspect current release, bundle, security, and test gates
- [completed] Run fresh production browser smoke, responsive, RTL, and assistant checks
- [completed] Review current UI, backend, data safety, and operational readiness evidence
- [completed] Calculate category scores, overall rating, and concrete blockers
- [completed] Record rating evidence and hand off recommendations

## Full App Rating

- [completed] Overall staging/readiness rating: 7.6/10
- [completed] Production readiness rating: 6.8/10 pending operational and security evidence

## Production Hardening Implementation

- [completed] Secure the AI provider boundary and add production security headers
- [completed] Complete semantic accessibility, dialog, responsive, RTL, and reduced-motion hardening
- [in_progress] Reduce shared JavaScript, split heavy routes, and close the strict mobile performance target (dependency advisories are now high/critical clean on Next 16.3.0)
- [completed] Add health/readiness, backup-restore, load-test, security-review, and support evidence
- [in_progress] Run the strict release gate against real evidence artifacts and fresh production-build verification; two performance checks remain pending

## Reports Workspace Redesign

- [completed] Inspect the current reports route, data contracts, and existing chart/table patterns
- [completed] Implement an Arabic-first analytics workspace inspired by the supplied reference
- [completed] Add richer KPIs, filters, visual summaries, quick actions, and a detailed inventory table without changing database data
- [completed] Verify light/dark mode, RTL, responsive geometry, accessibility, and production build behavior

## Release UI/UX Sweep and Main Upload

- [completed] Establish a clean baseline and inventory shared components/routes
- [completed] Audit and fix cross-system UI/UX, accessibility, responsive, RTL, and navigation defects
- [completed] Verify every route/component with lint, typecheck, tests, production build, and browser smoke
- [completed] Commit the complete release and push to `origin/main`

### Errors Encountered

- [logged] The first standalone full-audit command omitted its production server and received `ERR_CONNECTION_REFUSED`; rerun through the server lifecycle helper.
- [logged] The helper-managed audit server dropped the connection during credentials navigation; use a foreground production server for the audit, matching the proven E2E approach.
- [logged] The failed helper left the exact port listener active; stopped only that listener before starting the foreground audit server.
- [logged] The foreground audit server used the repository's default `NEXTAUTH_URL` (`localhost:3000`), so credentials redirect attempted that unavailable host; restart with `NEXTAUTH_URL` set to the audit origin.

## Global Design System and Industry RBAC/RLS

- [completed] Audit the current token/theme/component architecture, role model, tenant model, and affected workflows
- [completed] Define one three-layer ZainX token contract and reusable workspace/form/filter/table component patterns
- [completed] Implement the global design-system foundation and migrate the reported inventory/operations surfaces
- [completed] Add industry-aware role templates and an admin assignment workflow with tenant-safe authorization boundaries
- [completed] Add database/API authorization support that is compatible with PostgreSQL RLS and preserves existing data
- [completed] Verify responsive, RTL, accessibility, tests, Prisma migration safety, and production build
- [completed] Review the final diff and document deployment/migration boundaries

### Decisions

- Treat industry roles as templates that expand to explicit capabilities; never use the industry label itself as authorization.
- Keep tenant isolation mandatory and independent from role permissions so a role cannot cross organization boundaries.
- Build global UI primitives first, then migrate the three reported surfaces as reference implementations for the rest of the product.

### Errors Encountered

- [logged] Expected NextAuth augmentation at `src/shared/types/next-auth.d.ts`, but the file does not exist; locate the declaration via `rg --files` before editing.
- [logged] A PowerShell `rg` alternation for the NextAuth declaration was parsed as a pipeline because of quoting; switch to `Get-ChildItem` + `Select-String` for this Windows-specific lookup.
- [logged] The first unit-test patch assumed a test title that differs from the file; inspect the short test file and apply the additions against its actual structure.
- [logged] Integration tests use a separate test database that had not received the new membership migration; locate the test DB setup and deploy migrations there before rerunning. Cleanup errors are secondary effects of setup failing before records were created.
- [logged] Windows wildcard lookup assumed `vitest.config.ts` and `tests/setup.ts`, but this repo uses different filenames; enumerate with `rg --files` before the next lookup.
- [logged] After migrating the test database, legacy integration fixtures created new memberships without membership capabilities, so fresh authorization correctly denied them. Update fixtures and seed data to the new membership-scoped contract instead of weakening the runtime fallback.
- [logged] The first production geometry rerun found semantic heading-order violations in the shared workspace title and a reports metric. Corrected their HTML elements and reran the complete geometry/Axe sweep successfully.
