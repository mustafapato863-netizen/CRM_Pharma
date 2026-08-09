# Findings: CRM_Pharma

## Repository

- Next.js 15 application using React 19, TypeScript, Prisma 7, and PostgreSQL.
- `package-lock.json` and `node_modules` already exist.
- `package.json` provides `postinstall` (`prisma generate`), `build`, `lint`, `typecheck`, unit/integration/e2e tests, and a combined `check` script.
- Prisma config reads `DATABASE_URL` from dotenv and uses `prisma/schema.prisma` plus `prisma/migrations`.

## Environment and database

- The environment file was initially named `env`; it has now been renamed to `.env`.
- The `.env` file contains the expected keys: `DATABASE_URL`, auth secrets/URLs, AI key, and Supabase public settings.
- Prisma's `dotenv/config` can now load the local environment file.
- The database URL points to `localhost:5432/CRM_DB` after credentials are redacted; the password is non-placeholder and the connection succeeds.
- Current runtime is Node `24.12.0` / npm `11.6.2`; `package.json` requires Node `>=24.15.0 <25` and npm `>=11.12.1 <12`.
- Winget offers Node.js LTS `24.18.1`, but its silent install attempt timed out; runtime state is being checked before another attempt.
- npm was upgraded successfully to `11.12.1`; Node is still `24.12.0` pending the installer retry.
- The Winget child was stopped, but the Windows Installer process is access-protected; a user-local ZIP installation is the safer alternative.
- Installed official Node.js `24.18.1` in `C:\Users\musta\AppData\Local\node-v24.18.1-win-x64` and persisted it first in the user PATH.
- Upgraded global npm to `11.12.1` and installed PM2 `7.0.3`.
- Verified a fresh-shell-style PATH resolves Node `24.18.1`, npm `11.12.1`, and PM2 `7.0.3`.
- Under the upgraded runtime, `npm run check` passed: lint, typecheck, 22 unit tests, Prisma generation, and production build.
- Under the upgraded runtime, `npm run test:integration` passed: 7 files and 16 tests; Prisma reports the database schema is up to date.
- The original Winget MSI remains access-protected, but the user-local Node installation is active and the project is fully verified with it.

## Full UI/UX and backend audit

- Audit scope: database connectivity, migrations, automated tests, production build, authenticated routes, critical workflows, responsive layouts, RTL, accessibility, visual states, browser console, and failed network requests.
- Audit mode: read-only against the existing local seeded database.
- The first E2E attempt was blocked before app interaction because Playwright Chromium was not installed locally.
- Installed Playwright Chromium/FFmpeg/Headless Shell dependencies successfully.
- Python 3.14.2 is available, but the Python Playwright package was initially missing; the visual audit harness needs it.
- The first `with_server.py` visual-audit attempt saw port 3120 become ready, then received `ERR_CONNECTION_REFUSED` during login; no application route was audited in that attempt. A second run used a foreground production server with the correct callback URL and completed successfully.

## Final audit results

- Production browser audit completed against the seeded database using the `admin` account in read-only mode.
- Coverage: 62 authenticated route/viewport checks, 28 smoke checks, 10 RTL checks, 92 screenshots, browser console/page/network instrumentation, and the existing Playwright E2E suite.
- Backend/database verification: PostgreSQL connection succeeded, Prisma schema is up to date, integration tests passed (7 files/16 tests), the full project check passed, and all 6 existing E2E tests passed.
- Browser stability: 0 uncaught page errors. All audited document routes rendered; no body-level horizontal overflow was reported.
- Concrete defect: the platform tenants page loads at `/platform/tenants`, but the generated breadcrumb includes a clickable `Platform` link to `/platform`. The audit observed two 404 responses for the Next.js RSC request to `/platform`, and the source confirms the breadcrumb builds that parent href. This should be fixed or made non-clickable.
- Responsive/UX: desktop and mobile screenshots are visually coherent, and the main dashboard, party form, and platform tenants page stack cleanly. The mobile dashboard's recent-movements table visibly compresses/truncates content inside its card and should be reviewed for usability.
- Mobile interaction: the route checks recorded 31 touch-target flags, and the smoke checks recorded 12 more, for controls below the 44px threshold. Treat these as remediation candidates and verify actual control bounds after excluding layout/heuristic false positives.
- Accessibility: the route checks recorded 53 unlabeled-control flags, the smoke checks 25, and RTL checks 9. Some are likely false positives because the heuristic did not resolve associated `<label>`/`aria-labelledby` names; confirm with axe or manual keyboard/screen-reader checks before marking them as defects.
- Network noise: 1,189 `net::ERR_ABORTED` requests were mostly cancelled Next.js RSC prefetches while the harness moved rapidly between pages. They did not produce page errors or failed document loads and are not treated as backend failures. There were 2 HTTP 404 events, both the `/platform` RSC breadcrumb issue above.
- Audit artifact: `audit/full-ui/results/report.json` plus the captured screenshots in `audit/full-ui/results/screenshots/`.

## Enhancement implementation

- Breadcrumbs now treat `/platform` as a namespace-only segment, so the platform tenants page no longer exposes a broken parent link.
- Shared MUI control tokens now use the existing 44px minimum touch target, and custom header/sidebar controls were aligned to the same baseline.
- Shared search fields and navbar search inputs now expose accessible names independently of placeholder text.
- Dashboard recent movements now use a compact, readable card list on mobile and retain the full operational table from the `sm` breakpoint upward.
- Focused browser verification confirms the new mobile cards are visible at 375px, the desktop table is hidden at that breakpoint, the body remains exactly 375px wide, and the platform tenants breadcrumb contains no `/platform` link. Representative screenshots show the mobile cards remain readable and the desktop platform workspace retains its existing visual hierarchy.
- Focused control geometry found one remaining 40px unlabeled account-menu trigger in the mobile navbar; it was corrected with the localized account-menu label and 44px minimum height.
- Final production probe after the last build reports zero controls below 44px, zero console/page errors, valid platform breadcrumb links, and no horizontal overflow at 375px.
- AI assistant status: the floating trigger and action buttons already had accessible names and now inherit the shared touch-target baseline. The dedicated chat surface previously lacked dialog/focus semantics and a labeled composer; these are now addressed with dialog metadata, live message logging, Escape dismissal, focus restoration, and an explicit composer accessible name.
- Remaining AI security concern: administrator API keys are still persisted in localStorage and the client fallback sends them directly to Gemini/OpenAI. This should move behind a server-side secret/credential flow before production use; it was intentionally not changed in this UI-focused pass.
- Assistant visual verification confirms the desktop and mobile chat panel remains readable, the composer is visible, and the existing dashboard layout remains intact behind the non-modal assistant surface.
- Assistant regression coverage now passes: the panel opens as a labeled dialog, focuses the composer, exposes a live message log, closes with Escape, and restores trigger focus.

## Local AI knowledge inspection

- The assistant already has tenant-scoped, reviewed `AssistantKnowledgeArticle` retrieval plus `AssistantQuestion` source counters and variants. This provides a safe local learning loop for recurring questions and unanswered-question review.
- The server action currently checks reviewed FAQ knowledge before calling the external provider, but it has no live operational data retrieval. It is the correct boundary for adding a database-backed local answer before any provider call.
- Stock must use the existing `calculateBatchQuantity` rule: opening quantity plus positive `STOCK_IN`/`RETURN` movements minus `STOCK_OUT`/`DAMAGED`/`ADJUSTMENT` movements.
- Party balances must use the existing financial sign rule: `CUSTOMER_BALANCE` increases receivable, while `SUPPLIER_BALANCE` and `DUE_PAYMENT` decrease it. The assistant must query only the active tenant and selected fields.
- The local assistant implementation will classify read-only operational intents, enforce the current user's feature permission, limit result sizes, and return formatted summaries without exposing database credentials or raw records.
- The local retrieval service now answers product quantities, low stock, expiry, party balances, recent movements, unpaid/overdue balances, and dashboard summaries. It uses the existing quantity and balance calculations, tenant scoping, permission gates, and bounded result limits.
- The server action now prioritizes live local CRM retrieval, then reviewed tenant FAQ knowledge, then the configured external provider. Local questions continue through `AssistantQuestion.localCount` and variants so frequently asked gaps remain visible in Assistant Insights.
- Full verification is green after the local AI work: `npm run check` passed, integration tests passed at 8 files/20 tests, and production E2E passed at 8/8. The browser test confirmed the seeded live question “How many products do we have?” returns `Active products: 9` through the assistant UI.
- The local assistant does not require `API_AI_KEY` for supported operational questions. The pre-existing client-side fallback still allows an administrator to store an external provider key in `localStorage`; this remains a separate production security hardening item and is not needed for local CRM answers.

## Full app rating refresh

- Rating scope: production build quality, automated tests, database/integration safety, release gates, bundle/runtime signals, security headers, authenticated route behavior, responsive layout, RTL, accessibility, and live assistant behavior.
- Overall rating: 7.6/10 for a strong staging/release-candidate application; production readiness is 6.8/10 until the security and operational gates are closed.
- Functional correctness: 8.7/10. Current evidence includes a successful production build, 25 unit tests, 20 integration tests, 8/8 production E2E tests, live local-AI UI retrieval, tenant isolation coverage, and an up-to-date 13-migration PostgreSQL schema.
- UI/UX: 8.2/10. The visual system is coherent and distinctive, dashboard hierarchy is strong, mobile movement cards are readable, and the assistant surface is usable on desktop/mobile. The rating is held below 9 because the full current route sweep could not be rerun through the wrapper lifecycle and a formal axe/Lighthouse pass is not present.
- Accessibility/i18n: 7.4/10. RTL browser coverage and focused 44px/focus/assistant checks pass, but `AppPageHeader` renders visible page titles as MUI `h5` rather than semantic `h1`, and earlier route scans recorded unlabeled/touch-target findings that need a full axe/manual confirmation across all forms.
- Performance: 7.8/10. Repository bundle budgets pass (`sharedFirstLoadKb` 102 and all tracked route budgets pass), but the shared payload is above the stricter 90 KB mobile target and several data-heavy routes are approximately 380–390 KB first load.
- Security/data safety: 6.5/10. Server-side tenant/permission checks and isolation tests are strong, but no security headers are configured in `next.config.ts`/middleware, the legacy assistant API key is stored in browser `localStorage` and sent directly to providers, and `npm audit --omit=dev --audit-level=high` reports 4 high and 5 total vulnerabilities.
- Operational readiness: 5.5/10. The strict release gate remains blocked by backup restore drill, formal security review, and load-test evidence; the release document also lists monitoring/runbook and pilot sign-off as pending.
- Fresh gate evidence: bundle budgets passed, Prisma reports the database is up to date, the code-quality checker reported zero findings, and the current production E2E suite passed 8/8. The full-app visual harness wrapper again lost the server connection and left an exact project listener; that listener was verified and stopped safely, so the existing focused enhancement report remains the reliable visual artifact.

## Full app rating blockers

- P0/P1 release blocker: close the three strict release-gate items with real evidence, not environment flags.
- P1 security: move external AI credentials behind a server-side credential flow and add CSP, HSTS, Referrer-Policy, Permissions-Policy, and related headers.
- P1 supply chain: remediate the high-severity `brace-expansion`, `postcss`, and `sharp` advisories with compatible dependency upgrades and rerun the audit.
- P2 accessibility: make shared page headers emit one semantic `h1` and run axe plus keyboard/manual form coverage on every route family.
- P2 performance: reduce shared client JavaScript and split heavy data-grid/report surfaces where the stricter mobile budget matters.

## Production hardening implementation findings

- Removed the browser API-key/localStorage/direct-provider fallback from the assistant widget.
- Added an admin-only provider-status action exposing only configured/provider/localAvailable.
- Added generic external-provider failure responses so raw provider errors and secrets never reach the browser.
- Added nonce-based CSP, referrer, permissions, frame, content-type, and cross-origin headers in middleware; HSTS is conditional on production HTTPS.
- Added `/api/health` with a database probe and no secret-bearing response.
- Added explicit provider-boundary unit coverage for permission denial, secret non-exposure, and sanitized provider failures.
- A default `.next` production E2E launch encountered a stale missing Prisma vendor chunk; verification is moving to a fresh isolated `.next-hardening` build.
- The root middleware was not included in the production manifest for this `src/app` layout; moving it to `src/middleware.ts` fixed compilation and made the security headers observable.
- Fresh isolated production verification passed: 10/10 Playwright tests, including health, CSP/security headers, admin authentication, RTL, and live local AI.
- The route-wide accessibility sweep required explicit `h2`/non-heading semantics for section titles and KPI values because MUI subtitle variants otherwise render as `h6` and create heading-order violations.
- MUI `size="small"` controls required enforced 44px rendered dimensions and the sweep needed to ignore hidden `MuiSelect-nativeInput` implementation inputs while measuring user-facing controls.
- Fresh production geometry and axe evidence passed across 21 authenticated routes at 320, 375, 768, 1024, 1280, 1440, and 1920px: zero overflow, one H1 per route, zero unlabeled controls, zero sub-44px controls, and zero axe violations.

## Verification

- Dependency, database, integration, build, and runtime checks completed successfully; details are listed below.

## Errors Encountered

- `npm ci` failed because the lockfile is not synchronized with `package.json`: it reports `@emnapi/wasi-threads` mismatches and a missing `@emnapi/core` entry.
- The same command warned that the active Node/npm versions are below the declared engines.
- `npm install --package-lock-only --ignore-scripts` completed and reconciled the lockfile, with only engine warnings.
- A subsequent `npm ci --no-audit --no-fund` timed out after 303 seconds without producing a completion result.
- `npm ci --ignore-scripts --no-audit --no-fund` completed and installed 775 packages.
- `npx prisma generate` completed successfully with Prisma Client 7.9.1.
- The `.env` contains a non-placeholder database password and non-placeholder auth values; no secret values were printed.
- `npx prisma migrate status` connected successfully to PostgreSQL `localhost:5432/CRM_DB` and found all 13 migrations pending on the new database.
- `npx prisma migrate deploy` applied all 13 migrations successfully.
- `npx prisma db seed` initially did nothing because no seed command was configured in `prisma.config.ts`; the repository already contains `prisma/seed.ts` and its seed logic clears existing records before inserting demo/admin data.
- Added the missing `tsx` and `server-only` dependencies, registered the seed command, and updated `prisma/seed.ts` to use a standalone Prisma adapter/pool.
- `npx prisma db seed` completed successfully against `CRM_DB`: 1 admin, 9 products, 11 batches, 3 parties, 3 invoices, and 8 movements.

## Verification

- `npm run check` passed: ESLint, TypeScript, 22 unit tests, Prisma generation, and the Next.js production build all succeeded.
- `npx prisma migrate status` now confirms the database schema is up to date.
- `npm run test:integration` initially failed in six suites because Vitest did not load `.env`; the application itself and Prisma CLI do load it.
- `npm run release:check -- --strict` passed required checks but remains blocked by three evidence-only pending gates: backup restore drill, security review, and load test.
- A live development server check returned HTTP 200 for `/login` on port 3107; the temporary server was stopped and the port is closed.
- `npm run test:integration` passed after dotenv setup: 7 files and 16 tests.
- After wiring the seed command, seeding failed because `src/lib/prisma.ts` imports `server-only`, which is not declared/installed in `package.json`.
- Adding the missing `server-only` dependency fixed module resolution but confirmed that the package intentionally throws in the standalone seed process; `prisma/seed.ts` must not import the app-only Prisma singleton.

## Current production-hardening status

## Reports workspace redesign findings

- Reference direction: Arabic-first inventory analytics with a calm white/blue surface, compact filter strip, KPI cards, chart row, quick-report rail, and a dense inventory detail table.
- Reference hierarchy: page title/actions, filters, seven operational KPIs, category mix, inbound/outbound trend, warehouse comparison, top movers, alert ring, quick reports, then detail rows.
- The redesign should use existing MUI/theme tokens, real seeded CRM data, semantic headings, accessible labels, RTL-safe logical properties, and responsive stacking instead of a fixed desktop canvas.
- Implemented the workspace with eight live KPIs, query-backed inventory value and 30-day expiry counts, search/date/report-type filters, inbound/outbound activity bars, category mix, top movers, alert ring, quick-report/actions rail, and a detailed inventory table.
- The desktop grid keeps the main report area wide and the quick rail adjacent at 1440px in both LTR and RTL; mobile collapses to a single readable column without body overflow.
- Focused production E2E evidence is recorded in `tests/e2e/reports-redesign.spec.ts` and `test-results/reports-{en-desktop,ar-desktop,en-mobile}.png`; all 3 tests pass after the RTL layout correction.

- Verified release baseline is Next.js 16.3.0 with `src/proxy.ts`, direct flat ESLint config, and Lighthouse 13.4.1 evidence tooling.
- Final default Turbopack build and full authenticated E2E passed: 11/11 tests, 21 routes, seven viewport widths, full-document axe, RTL, assistant, health, security headers, and metadata.
- Final dependency audit passes the required production threshold with 0 high and 0 critical advisories; 2 moderate ExcelJS/uuid advisories remain.
- Final restore, security, load, route-geometry, and Lighthouse artifacts are present. Lighthouse medians are mobile performance 70, desktop performance 99, accessibility 100/100, and best-practices 100/100.
- Remaining strict performance blockers are measured, not inferred: shared first-load JavaScript is 102 kB versus the 90 kB target, and mobile Lighthouse performance is 70 versus the 90 target. The release gate correctly remains blocked until those targets are closed.

## Release UI/UX Sweep (2026-08-09)

### Requirements

- Review the entire system UI/UX and shared components, not only one route.
- Fix issues discovered during the pass, then verify the shipped production build.
- Commit and push the resulting release to the repository's `main` branch.

### Baseline

- The working tree already contains the prior ZainX login and 404 improvements, plus existing local audit/support artifacts.
- The project is a Next.js 16.3.0 App Router application using MUI, Prisma, next-intl, and a shared ZainX design-token layer.
- Existing audit evidence reports broad route coverage and prior fixes for breadcrumbs, touch targets, mobile movement cards, assistant semantics, and reports layout. This sweep will validate the current tree rather than assume older evidence is still current.

### First production-browser findings

- The smoke metadata test still expected the retired `ZGen` brand name; the application correctly renders `ZainX`. The test was updated to assert the current brand.
- The full geometry sweep found the global `.MuiInputBase-input` override had been relaxed for the login label fix, which made real input/select elements measure below the 44px touch baseline across many routes. The global target is restored and the compact override is now scoped only to the login surface.
- The metadata smoke test also contained an outdated description assertion; it now matches the canonical ZainX site description.
- The first full-audit attempt did not start its server and failed before app interaction; this is a harness lifecycle issue, not an application failure.
- The helper-managed rerun also dropped the connection during login; the production E2E suite remains stable, so the full audit will use a foreground server with an explicit port.
- The foreground audit reproduced the failure as an auth callback-origin mismatch: `signIn` redirected to `localhost:3000` from `.env`, while the audit server was on 3107. This is harness configuration; production E2E explicitly overrides `NEXTAUTH_URL` and passes.

### Final verification findings

- Full foreground audit completed current production output: 62 route checks, 28 smoke checks, 10 RTL checks, 0 console errors, 0 page errors, and 0 HTTP errors.
- The audit recorded 2,486 `net::ERR_ABORTED` requests, all Next.js RSC prefetch cancellations during rapid navigation; no failed document/API response accompanied them.
- The audit's remaining accessibility/touch counts are false positives from hidden MUI native select inputs and controls whose accessible names are supplied through associated labels; the stricter production geometry + axe suite reports zero violations.
- Final Playwright suite passed 14/14, including the full seven-viewport route geometry and axe sweep.
- Release gate evidence is current: bundle budget passes its tracked route limits but remains pending the strict 90 kB shared target (102 kB); Lighthouse is accessibility/best-practice 100 and desktop performance 98, but mobile performance remains 70 against the 90 target. These are measured performance blockers, not UI correctness failures.

## Global Design System and Industry RBAC/RLS (2026-08-09)

### User intent

- Replace inconsistent one-off filters, forms, workspaces, tables, and navigation treatments with a clear system used everywhere.
- Make role administration easier by starting from the tenant's industry while retaining safe, granular access control.
- Prepare the authorization model for PostgreSQL row-level security rather than relying only on hidden UI navigation.

### Design-system direction

- Use a three-layer contract: ZainX primitives -> semantic purpose tokens -> component tokens.
- Standardize component anatomy and states for page headers, sections, filters, fields, action bars, data grids, empty states, alerts, and status badges.
- Preserve a minimum 44px interactive target, visible focus, RTL logical properties, responsive stacking, and reduced-motion behavior.

### Authorization direction

- Industry determines recommended role templates and module defaults, not data access by itself.
- Authorization must resolve tenant membership + explicit role capabilities + resource scope.
- PostgreSQL RLS context must be set per request/transaction and fail closed when tenant or actor context is missing.

### Current implementation inventory

- Next.js 16.3 App Router with MUI 9, Prisma 7, PostgreSQL, next-auth, and next-intl.
- Existing shared UI includes `PageShell`, `AppPageHeader`, `SectionCard`, theme configuration, and a ZainX/Sapphire color module, but workflow components still compose raw MUI surfaces independently.
- Existing authorization stores a JSON permissions object on `User`; pages call `hasPermission`, while tenant ownership is mostly enforced by adding `tenantId` to Prisma queries.
- `Tenant` already has an `IndustryProfile`, and `TenantMembership` exists, so industry-aware role templates can build on the current domain without replacing tenant onboarding.
- No first-class Role/Permission models were found in the schema inventory; permission bundles are therefore difficult for admins to reason about and PostgreSQL cannot consume the JSON UI convention directly as a durable RLS policy contract.
- The reported screens map to the product filter surface and inventory operations workspace; both should be migrated through reusable design-system components rather than local visual patches.

### Detailed architecture findings

- A strong ZainX palette and MUI theme already exist, but component tokens are shallow and shared workflow primitives are incomplete; local pages still repeat padding, borders, headers, helper copy, grids, and action placement.
- `SectionCard` and `AppDataGrid` are useful starting points, yet filters, form sections, inline guidance, responsive field grids, sticky action bars, and permission matrices have no single global contract.
- Current `User.permissions` is global to the user, while membership role is tenant-specific. If one user belongs to multiple tenants, editing permissions for one tenant can unintentionally affect the others; capabilities belong on the membership/role assignment boundary.
- `TenantRole` currently provides only OWNER/ADMIN/MANAGER/OPERATOR/VIEWER labels, and new users are always assigned OPERATOR even when the selected permission set represents another job.
- The current users UI exposes a flat checkbox wall. It needs industry role presets, grouped capabilities, a clear scope summary, and optional advanced overrides.

### Reported UI root causes

- Products already imports shared filter/search/workspace helpers, but the filter contract still renders as a large nested card with floating labels, weak hierarchy, and a result count disconnected from the table.
- Operations mixes a second legacy quick-entry workspace with local 36px controls and one-off button/table styling; this conflicts with the global 44px accessibility baseline and creates the dense, horizontally clipped layout shown by the user.
- The current global CSS forces heights using `!important`, while individual workflow components fight it with local sizes. The design system needs explicit density variants instead of competing overrides.
- The users page derives role labels from permission combinations rather than the tenant membership role, so the admin cannot see or edit the actual authorization assignment.
- Authentication snapshots `User.permissions` into the JWT at login. The migration must load effective membership capabilities and include a compatibility fallback for existing users.

### Next.js 16 constraints

- The bundled App Router guidance requires authentication and authorization to be rechecked inside every Server Action; hiding a control or protecting only the page is insufficient.
- Client input may carry identifiers and requested changes, but tenant/resource ownership must be reloaded from trusted server state before mutation.
- Forms should expose pending/error state accessibly and mutations should revalidate only the affected route or tag.
