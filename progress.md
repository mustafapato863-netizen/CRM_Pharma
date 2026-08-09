# Progress Log: CRM_Pharma

## Session

- Started setup investigation.
- Created planning files.
- Confirmed the app uses Next.js + Prisma + PostgreSQL.
- Found an environment file named `env`, not `.env`; this is likely preventing automatic dotenv loading.
- Confirmed dependencies are already checked in/installed locally.
- The configured database target is `localhost:5432/CRM_DB` (credentials withheld).
- Node `24.12.0` and npm `11.6.2` are below the versions declared by the project.
- Renamed `env` to `.env` without changing its contents.
- `npm ci` failed safely before installation because `package-lock.json` is out of sync with `package.json`; it also reported the Node/npm engine mismatch.
- Refreshed `package-lock.json` with npm's package-lock-only mode.
- The following clean install timed out; partial-install state is being checked before choosing the next attempt.
- Re-ran the install with lifecycle scripts disabled; 775 packages installed successfully.
- Generated Prisma Client successfully.
- Confirmed `.env` credentials are non-placeholder without exposing values.
- Confirmed PostgreSQL connectivity; all 13 repository migrations are pending on `CRM_DB`.
- Applied all 13 migrations successfully.
- Found the documented seed command was unconfigured; added the existing seed entrypoint to Prisma config and will install its missing `tsx` runner.
- Installed `tsx` and attempted seeding; it failed immediately because the Prisma singleton imports the undeclared `server-only` package.
- Added `server-only` to runtime dependencies; the seed then failed as expected because that marker package cannot run in a standalone Node process.
- Updated `prisma/seed.ts` to use a standalone Prisma adapter/pool and successfully seeded `CRM_DB`.
- `npm run check` passed completely: lint, typecheck, all 22 unit tests, Prisma generation, and production build.
- Integration tests exposed a test-runner configuration gap: Vitest was not loading `.env`; release checks passed required gates but reported three non-setup evidence items as pending.
- Added dotenv loading to Vitest; all 7 integration files and 16 tests passed.
- Verified a live dev server response (`/login` returned HTTP 200) and stopped the temporary server.
- Restored generated `tsconfig.tsbuildinfo`; only intentional setup/configuration files remain modified.
- Started runtime/tooling upgrade phase: target Node `24.15.x`, npm `11.12.x`, and optional PM2 if missing.
- Attempted to install Node.js LTS `24.18.1` via Winget; the installer command timed out after 184 seconds.
- Upgraded global npm successfully to `11.12.1`; Node remains at `24.12.0` while the stalled MSI is resolved.
- Stopped the stalled Winget process; the MSI child could not be stopped due to access protection, so the plan changed to the official user-local ZIP distribution.
- Installed and checksum-verified the official Node.js `24.18.1` ZIP, updated the user PATH, and upgraded npm to `11.12.1`.
- Installed PM2 `7.0.3` globally and verified the runtime/tool resolution with a simulated fresh shell.
- Re-ran the full project check under Node `24.18.1` / npm `11.12.1`; all checks and the production build passed.
- Re-ran integration tests and Prisma migration status under the upgraded runtime; both passed.
- Restored generated TypeScript build metadata. Temporary archive cleanup was blocked by policy, so it remains in the OS temp directory only.
- Started full UI/UX, frontend, and backend audit using the existing local admin account and seeded data without resetting the database.
- Existing Playwright E2E suite was attempted with `admin` / `admin@123`; all six tests were blocked by the missing Chromium executable before navigating to the app.
- Installed the required Playwright Chromium browser bundle successfully.
- Confirmed the webapp-testing Python harness needs the missing `playwright` package before the visual audit can run.
- Installed Python Playwright and its browser runtime; the first helper-managed production server connection dropped before browser login, so the server will be run in a foreground cell for diagnosis.
- Re-ran the visual audit with a foreground production server and correct `NEXTAUTH_URL`; the audit completed and saved `audit/full-ui/results/report.json` plus 92 screenshots.
- Completed authenticated route coverage, smoke checks, RTL checks, responsive screenshots, console/page/network capture, and visual inspection of representative desktop/mobile pages.
- Confirmed the existing Playwright suite passes all 6 tests with the requested admin credentials.
- Found one concrete platform breadcrumb defect: the tenants page is `/platform/tenants`, but its `Platform` breadcrumb points to missing `/platform` and generated RSC navigation receives 404 responses.
- Found mobile touch-target and heuristic unlabeled-control flags for follow-up; no uncaught page errors or body-level horizontal overflow were observed.
- Completed the full audit and prepared the findings for handoff; no application code or database data was changed during the audit.
- Started the enhancement pass requested after the audit, keeping the database untouched.
- Fixed breadcrumb generation so the platform namespace is not rendered as a link to missing `/platform`.
- Raised shared MUI buttons, icon buttons, inputs, sidebar items, language/theme controls, and navigation controls to the 44px touch-target baseline.
- Added accessible names to shared search fields and navbar search inputs.
- Added a dedicated mobile card layout for dashboard recent movements while keeping the full table for larger screens.
- Initial typecheck caught the MUI v7 `TextField.inputProps` API mismatch; migrated the accessible-name additions to `slotProps.htmlInput`.
- Focused Chromium verification passed at desktop and 375px mobile: no page/console errors, no horizontal overflow, mobile cards visible, desktop table hidden on mobile, and the invalid `/platform` breadcrumb link removed.
- The focused geometry probe identified the mobile account-menu trigger as the last small/unlabeled control; added the localized `Account menu` name and raised it to 44px.
- Production verification initially hit a stale orphaned audit server after rebuilding; stopped the exact process, reran against the fresh build, and confirmed the account trigger now has the localized label and 44px height. Its mobile width will be aligned to 44px in the final touch-target pass.
- The final verifier encountered an overly strict table-selector assumption after the responsive change; made the verifier handle an absent mobile table node safely before rerunning.
- Final production verification passed: valid breadcrumb links only, mobile cards visible, table hidden at 375px, body width 375px, zero small interactive controls, and zero console/page errors.
- Final `npm run check` passed: lint, typecheck, 22 unit tests, Prisma generation, and production build. Integration tests passed: 7 files/16 tests. E2E passed: 6/6 tests.
- Final mobile screenshot inspection confirms the movement cards are readable and preserve the existing visual system.
- Started the AI assistant enhancement pass: added dialog semantics, live message-region semantics, focus-on-open/focus-restore-on-close, Escape dismissal, trigger state metadata, labeled composer input, and labeled settings dialog.
- Added `tests/e2e/assistant.spec.ts` covering the assistant open/focus/log/Escape interaction.
- Assistant E2E caught omitted `aria-expanded` on the closed trigger; changed the attribute to explicit string values for stable accessible-state output.
- One E2E command used the optional unbuilt `.next-e2e` directory; rerun is configured against the verified `.next` production build.
- Focused assistant browser artifacts captured at desktop and mobile; visual inspection confirms the panel and composer remain usable.
- Final assistant validation passed: lint/typecheck, build, 22 unit tests, 16 integration tests, and 7/7 E2E tests including `tests/e2e/assistant.spec.ts`.
- AI assistant enhancement phase complete. API-key localStorage/direct-provider fallback remains explicitly documented for a future server-side security pass.
- Started local AI knowledge enhancement: inspected the assistant action, tenant context, permission map, stock quantity helper, expiry queries, party financial service, and assistant question/knowledge schema.
- Confirmed the existing reviewed knowledge articles and question counters can continue to feed the local learning loop while live CRM answers are added at the server action boundary.
- Added `src/features/assistant/utils/local-crm-knowledge.ts` with deterministic English/Arabic intent routing and tenant/permission-safe read-only CRM retrieval.
- Added live local answers for product stock, low stock, expiry, party balances, recent movements, unpaid/overdue balances, and dashboard summaries; all queries select bounded operational fields and never expose credentials.
- Updated `askAssistantAction` to return `LOCAL` answers before reviewed FAQ or external provider fallback, and updated the assistant system prompt to recognize supplied live context.
- Added unit intent coverage and database-backed integration coverage for derived stock, expiry, party balance, permission denial, server-action routing, and LOCAL question tracking.
- Focused local AI validation passed: typecheck, ESLint, 25 unit tests, and 7 local assistant integration tests.
- Full project check passed after local AI work: lint, typecheck, 25 unit tests, Prisma generation, and production build.
- Full integration suite passed: 8 files and 20 tests.
- Production E2E passed: 8/8 tests, including live assistant database retrieval from the seeded admin session.
- Confirmed the Playwright server left port 3100 free; no long-running audit server remains.
- Local AI knowledge enhancement complete. The remaining documented security item is the legacy browser `localStorage` external-provider fallback; supported local database answers work without that key.
- Started a fresh full-app rating refresh against the current post-local-AI build.
- Bundle budgets passed and Prisma confirmed the schema is current.
- `npm audit --omit=dev --audit-level=high` found 4 high and 5 total dependency vulnerabilities; no automatic fix was applied because the suggested forced fixes include breaking changes.
- The code-review quality checker passed with zero findings after forcing UTF-8 output for its Windows emoji banner.
- The strict release gate remains blocked by three explicit operational evidence items: backup restore, security review, and load test.
- Fresh production E2E passed 8/8, including the live local AI question. The full visual wrapper reproduced its known connection/lifecycle failure; the exact leftover listener was verified as this project’s Next process and stopped safely.
- Full app rating complete: 7.6/10 staging/release-candidate quality; 6.8/10 production readiness.

## Reports workspace redesign

- Started the reports redesign from the supplied Arabic inventory-dashboard reference.
- Captured the visual requirements as persistent findings before implementation: KPI-first hierarchy, filters, charts, quick actions, detail table, and RTL/responsive behavior.
- Visual capture attempt 1 failed because the isolated server inherited `NEXTAUTH_URL` for the existing port-3000 server; the next attempt will override the callback URL explicitly.
- Focused Playwright capture attempt 2 confirmed the same repository callback-url behavior; the test now returns to `/dashboard` on its own origin after the credentials request so `.env` remains untouched.
- Implemented the reports workspace redesign: eight live KPI cards, searchable/date/type filters, inbound/outbound activity trend, category distribution, top-moving products, alert summary, quick reports/actions, and a detailed inventory table.
- Added live inventory value and expiring-within-30-days metrics to the reports summary query without changing database data.
- Added English/Arabic report labels and a focused `tests/e2e/reports-redesign.spec.ts` regression suite for desktop hierarchy, RTL, mobile overflow, and search filtering.
- Production verification passed after rebuilding: lint, typecheck, production build, and 3/3 reports E2E tests. Final screenshots confirm the quick-report rail stays adjacent at desktop widths in both LTR and RTL, while the mobile layout remains stacked and overflow-free.

## Production hardening

- Started the 10/10 hardening implementation with security/AI as the first gate.
- Completed server-only AI provider handling, safe admin provider status, sanitized errors, security headers, CSP nonce propagation, and the database/application health endpoint.
- Added provider-security unit coverage; lint, typecheck, and 28 unit tests pass.
- Added production E2E checks for `/api/health`, security headers, CSP nonce output, and HSTS behavior.
- Production E2E exposed a stale default `.next` vendor artifact; the next verification run will use a fresh `.next-hardening` build.
- Security/AI Phase 1 completed on a fresh `.next-hardening` production build: all 10 E2E tests passed, including the health endpoint, security headers/CSP nonce, seeded admin login, RTL, and live local AI.
- Moved the middleware to `src/middleware.ts` so Next compiles it with this `src/app` project layout; the production manifest now reports the middleware and headers are observable.
- Completed Phase 2 accessibility and responsive hardening: semantic heading hierarchy, native MUI labels, named progress indicators, readable table action headers, enforced touch targets, and route-wide responsive geometry/axe evidence.
- Fresh production route sweep passed for 21 authenticated routes at seven widths with zero overflow, duplicate/heading/label/touch-target issues, and zero axe violations; evidence is recorded in `audit/release/route-geometry.json`.

- Upgraded the verified release baseline to Next.js 16.3.0 after resolving the earlier server/client boundary failures; default Turbopack build, full 11/11 E2E, lint, typecheck, unit, and integration suites pass.
- Migrated the security boundary from deprecated `src/middleware.ts` to Next 16 `src/proxy.ts`, updated the security-review evidence script, and fixed missing party metadata by using the existing `parties.details` translation.
- Added reproducible backup/restore, security-review, authenticated load-test, bundle-evidence, and Lighthouse median scripts/artifacts. High/critical dependency audit findings are now zero.
- Strict release gate is reduced to two measured performance blockers: 102 kB shared JS versus the 90 kB target and mobile Lighthouse performance median 70 versus 90; desktop performance and accessibility/best-practice scores pass.

## Release UI/UX sweep and main upload (2026-08-09)

- Started a full-system UI/UX release pass requested by the user.
- Read the planning-with-files and UI/UX Pro Max guidance; the pass will prioritize accessibility, touch targets, responsive layout, route recovery, and production verification.
- Confirmed the current branch is `main`, with prior login and 404 changes still uncommitted and the repository containing existing audit/support artifacts.
- Baseline `npm run check` passed: lint, typecheck, 28 unit tests, Prisma generation, and production build.
- Production E2E found two actionable failures: a stale `ZGen` expectation in `tests/e2e/smoke.spec.ts`, and widespread below-44px real input/select geometry caused by the login-specific global input-height relaxation.
- Updated the metadata test to assert ZainX and scoped the compact input-height override to `.login-form-surface` while restoring the global 44px touch baseline.
- The rerun exposed a second stale metadata assertion (the description wording had changed to the canonical ZainX site description); updated the test to the current copy.
- Full audit attempt 1 failed immediately because it was run without a server; the next attempt uses the production server lifecycle helper and an isolated temporary output directory.
- Helper-managed full audit attempt 2 reached the server but lost the connection during login; switching to a foreground production server to avoid the known lifecycle race.
- The failed helper left port 3107 occupied; verified the exact listener and stopped only that process before the foreground retry.
- Foreground audit attempt 3 reached the login page but the auth callback targeted the default `localhost:3000`; confirmed via Playwright request-failure instrumentation and will restart with `NEXTAUTH_URL=http://127.0.0.1:3107`.
- Foreground full audit completed successfully with the corrected auth origin: 62 route checks, 28 smoke checks, 10 RTL checks, 0 console/page/HTTP errors. The 2,486 request failures were all cancelled RSC prefetches during rapid route traversal.
- The audit's heuristic unlabeled/small-control findings were inspected and traced to hidden MUI native select inputs/label associations; the production geometry + axe test is the authoritative check and passed.
- Final full Playwright suite passed 14/14, including seven viewport widths, route geometry, axe, smoke, RTL, reports, assistant, health, and security headers.
- Integration tests passed 8 files/20 tests and bundle budgets passed. The strict release gate remains pending only on measured bundle/mobile-Lighthouse targets: shared first load 102 kB vs 90 kB and mobile performance median 70 vs 90; desktop performance 98 and accessibility/best-practice 100.
- Committed the verified UI/UX release as `1a89eea` (`Polish ZainX UI and release verification`); the next step is pushing `main` to `origin`.

## Global design system and industry RBAC/RLS (2026-08-09)

- Started the requested cross-system design-system and industry-aware authorization pass.
- Read the planning, three-layer token/component specification, state/accessibility, and backend security guidance.
- Established the core rule that industry supplies role templates while tenant isolation and explicit capabilities remain the real authorization boundary.
- Inventoried the stack and existing domain: shared shell components exist, permissions are currently JSON on users, tenant membership and industry profile already exist, and workflow styling remains locally composed.
- Read the project-bundled Next.js 16 authentication, Server Action, and forms guidance before implementation; server-side authorization will be enforced at each mutation boundary.
- Reviewed the theme, component tokens, tenant context, schema, and user administration flow. Identified the main authorization defect: permissions are user-global while roles are tenant-specific.
- Traced the three reported UI surfaces. The visual problems come from incomplete shared workflow primitives and legacy local density overrides, not from the brand palette itself.
- Confirmed Prisma uses the quoted `TenantMembership` table and that the initial tenant migration already inferred membership role from legacy permission JSON, which provides a safe precedent for backfilling membership capabilities.
- Defined and documented the global three-layer token and component contract, then added shared control-grid, workflow selector, notice, action-bar, and expanded workspace/filter primitives.
- Migrated the product filters, generic operations workspace, and stock quick-entry surfaces toward the shared contract; removed local 36px controls and reduced the wide-entry table footprint.
- Added industry job templates, grouped capabilities, tenant/branch scopes, membership-scoped permission fields, a role-first admin selector, fresh membership authorization hydration, and PostgreSQL RLS context/policy infrastructure.
- Prisma validation, production build, lint, typecheck, and 39 unit tests pass. The production Neon database migration applied successfully; integration setup then revealed its separate test database still needs the same migration.
- Applied the migration to the local integration database and updated test/seed/backup fixtures to store membership capabilities. Integration tests now pass 8 files/20 tests.
- Final verification passes: lint, TypeScript, production build, 11 unit files/39 tests, 8 integration files/20 tests, and all 14 production E2E cases (13 in the full run plus the corrected geometry/Axe rerun).
- The final geometry/Axe rerun passes after correcting the shared workspace heading level and treating the reports alert total as data rather than a heading.
- Reviewed the final diff for credentials and migration boundaries. The Neon and integration databases are migrated; RLS policies are enabled but intentionally not forced while the owner connection remains in use. A least-privileged runtime role must only be enabled after each tenant DAL path is wrapped with `withTenantRlsContext`.
