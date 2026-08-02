# Project SEO Enhancement Plan

## Goal

Improve SEO metadata for every public and protected App Router page in Arabic and English without exposing authenticated business data to search engines.

## Scope

- Centralize locale-aware title, description, canonical, Open Graph, and robots metadata.
- Add missing metadata to all route pages, including stock entry/exit, root, maintenance, and not-found.
- Generate locale-aware `hreflang` alternates where a safe route equivalent exists.
- Preserve `noindex` for the private SaaS workspace and keep `robots.txt` closed to crawlers.
- Validate with typecheck, lint, production build, route inventory, and Lighthouse on the public login surface.

## Phases

| Phase | Status | Output |
|---|---|---|
| 1. Route and metadata audit | Complete | All 28 `page.tsx` routes inventoried |
| 2. Metadata architecture | Complete | Shared locale-aware metadata helper |
| 3. Page-by-page implementation | Complete | Metadata on every relevant route |
| 4. Verification and regression review | Complete | Build, lint, typecheck, E2E, and bundle evidence |

## Decisions

- Authenticated operational pages remain `noindex, nofollow`; their metadata supports navigation and accessibility but must not make tenant data searchable.
- The login page is the SEO-auditable public entry point and will receive stable initial-head metadata.

## Errors Encountered

| Error | Attempt | Resolution |
|---|---|---|
| Existing planning files describe the previous stack optimization task | 1 | Preserve historical notes below and append this focused SEO plan |
| Playwright title locator returned empty text for `<title>` | 1 | Use `page.title()` for document title assertions |

## Completed Implementation

- `src/shared/config/metadata.ts` now centralizes canonical, Open Graph, Twitter, locale, and private robots metadata.
- All App Router page routes now declare metadata, including root, stock redirects, maintenance, and dynamic edit/detail routes.
- `not-found` now uses a server metadata wrapper plus a client content component.
- `robots.txt` remains disallowed for the private workspace; authenticated routes remain `noindex, nofollow`.
- Playwright checks metadata on all protected routes and Arabic Open Graph locale handling.

---

# Technology Stack Optimization Plan

## Goal

Create an implementation-ready optimization plan for the current Next.js SaaS codebase. The plan must be safe for execution by a smaller model, preserve current behavior, and define exact validation gates.

## Scope

- Dependency cleanup and version alignment
- Authentication stack consolidation
- Client bundle and provider optimization
- MUI and DataGrid architecture boundaries
- Export workload isolation
- Testing and CI quality gates
- Documentation alignment

## Non-Goals

- No application code changes in this planning task
- No database schema or SaaS multi-tenancy implementation
- No MUI replacement or visual redesign
- No destructive package removal during planning

## Phases

| Phase | Status | Output |
|---|---|---|
| 1. Baseline audit | Complete | Verified dependency, build, bundle, auth, and test findings |
| 2. Risk and dependency mapping | Complete | Ordered changes with prerequisites and rollback points |
| 3. Implementation task design | Complete | Small tasks with files, commands, and acceptance criteria |
| 4. Verification strategy | Complete | Automated and manual release gates |
| 5. Final plan publication | Complete | Detailed plan in `docs/01_PROJECT` |
| 6. Implementation | Complete with follow-ups | Core stack, auth, performance, QA, CI, and documentation changes implemented |

## Guardrails

- Preserve all existing user changes in the dirty worktree.
- Use one authentication/session system only, but do not remove Supabase until usage is verified.
- Keep MUI as the current UI foundation.
- Do not mix SaaS data-model migration into dependency cleanup.
- Each implementation task must pass its own checks before the next task starts.
- Do not regress the real test suite back to a placeholder script.

## Baseline Verification

- `npm run lint`: passed on 2026-08-01.
- `npm run build`: passed on 2026-08-01.
- Shared first-load JavaScript: 102 kB.
- Data-heavy routes: approximately 633-641 kB first-load JavaScript.
- `OPT-00`: complete; baseline saved at `docs/01_PROJECT/TECH_STACK_OPTIMIZATION_BASELINE.md`.

## Errors Encountered

| Error | Attempt | Resolution |
|---|---|---|
| Initial parallel audit timed out | 1 | Split commands and increased command timeouts |
| PowerShell parsed the ripgrep regex incorrectly | 1 | Replaced the complex quoted regex with multiple `-e` patterns |
| Playwright Chromium download failed with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` | 1 | Do not retry the same download; inspect locally installed Chrome or defer E2E browser execution |
| Initial permission characterization assumed strict booleans and synchronous return | 1 | Updated tests to record current truthy and async behavior before AUTH-01 |
| Analyzer helper returned `spawnSync npm.cmd EINVAL` on Windows | 1 | Change the helper to use a constant npm command with `shell: true` on Windows |
| Production audit retained transitive advisories after safe patches | 1 | Do not force-downgrade or add unverified overrides; document the 0-critical residual and keep upstream-compatible upgrades as follow-up |
| E2E seed script initially missed local `.env` loading | 1 | Add direct `dotenv` dependency and load `dotenv/config` in the standalone seed script |
| Recursive cleanup of generated Playwright artifacts was blocked by the environment policy | 1 | Add `test-results/` and `playwright-report/` to `.gitignore`; no source artifact is tracked |
| Parallel final checks exposed an E2E route union type error and a temporary `tsconfig.tsbuildinfo` write lock | 1 | Add an explicit route type and rerun typecheck serially |

## Implementation Status

- Core implementation tasks `OPT-00`, `QA-01`, `QA-02`, `AUTH-01`, `AUTH-02`, `DEP-01`, `PERF-01`, `PERF-02`, `UI-01`, `VER-01`, `CI-01`, and `DOC-01`: complete.
- `UI-02A`: partial. `StockMetricCard` was extracted safely; full workspace decomposition is deferred.
- `UI-02B` and `UI-02C`: deferred maintenance tasks, not required to complete the stack/security/performance objective.
- `RELEASE-01`: complete for local automated gates. Browser E2E is configured and runs locally through the installed Microsoft Edge channel; CI remains configured to install and run its own browser.
- `QA-03`: complete. Local PostgreSQL migrations are current, the `admin` credentials were verified, and production-style Playwright QA passed 5 tests including 20 protected workspace and operation-entry routes plus Arabic RTL visual regression coverage.
- `RTL-01`: complete. MUI now receives a real RTL Emotion cache, the sidebar remains on the expected side in Arabic, and the stock quick-entry controls use a readable responsive column allocation.
- E2E reliability follow-up: Playwright can use an isolated `.next-e2e` build and configurable port, so local dev servers cannot overwrite production browser-test artifacts.
