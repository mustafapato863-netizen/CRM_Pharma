# Findings

## Verified Stack

- Next.js 15 App Router, React 19, TypeScript, PostgreSQL, Prisma.
- MUI is the real UI foundation and is imported by more than 80 source files.
- MUI DataGrid is used by core inventory, product, party, batch, ledger, and expiry workflows.
- React Hook Form and Zod are actively used and should remain.
- next-intl is widely used and should remain.

## Dependency Findings

- `zustand` has no source imports.
- `framer-motion` has no source imports.
- `@supabase/supabase-js` has no direct source imports.
- `@supabase/ssr` is used only by Supabase utility files and middleware session refresh.
- `@auth/prisma-adapter` has no source imports.
- TanStack Query is installed through a global provider but has no feature query usage.
- ExcelJS is used in multiple export utilities and must be isolated from initial route bundles.

## Architecture Findings

- Middleware currently combines Supabase session refresh with NextAuth JWT validation.
- The application login and server-session flow use NextAuth.
- Project package-decision documents describe Tailwind/shadcn as the chosen UI stack, but those packages are not present in the current `package.json` and the application uses MUI.
- A shared `AppDataGrid` wrapper already exists and provides a migration boundary.
- Many operational workspaces are large Client Components.
- The current `test` script is a placeholder and no real test suite is configured.
- `eslint-config-next` major version is 16 while Next.js is major version 15; versions should be intentionally aligned.

## Current Quality Evidence

- Production build passes.
- ESLint passes.
- Shared route JavaScript is reasonable, but DataGrid routes are significantly heavier.
- Existing dirty worktree changes are unrelated UI work and must not be modified by this planning task.

## Detailed Call-Path Findings

- `src/shared/providers/Providers.tsx` wraps the entire application in `QueryProvider` even though no feature calls `useQuery` or `useMutation`.
- Seven export modules statically import `exceljs`; these modules are reachable from interactive workspaces and should load the library only after an export action.
- `tests/unit`, `tests/integration`, and `tests/e2e` exist as empty directories.
- No CI workflow files were found under `.github`.
- NextAuth uses credential authentication with JWT sessions and PostgreSQL user records.
- Supabase middleware executes `auth.getClaims()` on every matched middleware request before NextAuth checks its own JWT.
- Supabase browser and server client helpers have no verified feature callers.
- The Next.js route handler delegates GET and POST authentication to the root `auth.ts` options.
- The root provider boundary includes MUI, React Query, and toast infrastructure for every route, including authentication pages.
- `src/lib/auth.ts` and `src/lib/permissions.ts` both expose permission checks with different `requirePermission` signatures.
- The dashboard route group contains 16 top-level operational areas, while middleware protects only 9 prefixes.
- The dashboard layout performs a server-side session redirect as a second protection layer, but middleware coverage should still be consistent.
- The largest Client Components are stock movement quick entry (about 1,885 lines), invoice workspace (about 1,491), users (about 1,266), and reports (about 806).
- Five Excel export functions have verified UI call sites; two additional Excel export modules currently have no verified callers.
- The verified local runtime is Node.js 24.15.0 with npm 11.12.1.

## Implementation Findings

- Real Vitest unit/integration scripts and Playwright configuration are now present; the test command is no longer a placeholder.
- NextAuth is the only active session boundary. Supabase helper files and unused Supabase packages were removed after source-reference verification.
- Dynamic ExcelJS imports reduced the measured first-load JavaScript for heavy routes by approximately 40% without changing export APIs.
- `eslint-config-next` is aligned with Next 15, and Node/npm versions are pinned through `.nvmrc`, `package.json` engines, and dependency policy documentation.
- Production dependency patching removed the critical `next-auth` advisory and updated Next, Prisma, and related packages without using `npm audit fix --force`.
- Current `npm audit --omit=dev` still reports 6 transitive advisories: 4 high and 2 moderate, with no critical findings. The remaining findings are in nested Next `postcss`/`sharp`, `brace-expansion`, and ExcelJS's UUID dependency and require an upstream-compatible update or focused verification before overriding.
- The local Playwright browser could not be installed because the environment rejected the download certificate (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`) and no system Chromium/Chrome/Edge was available. CI installs Chromium with `--with-deps`.

## SEO Audit Findings (2026-08-02)

- The app has 28 App Router routes, but metadata is inconsistent across routes.
- `src/app/(dashboard)/stock/in/page.tsx` and `stock/out/page.tsx` do not define page metadata.
- Root `/` and `not-found` do not define a clear page-level metadata contract.
- Most page `generateMetadata` functions return only `title` and `description`; shared canonical and Open Graph fields are not consistently emitted.
- The login route previously read locale cookies inside `generateMetadata`, which caused the description to be streamed too late for Lighthouse's initial-head audit. It now uses static metadata.
- The workspace is authenticated and tenant-sensitive, so SEO must not be improved by making dashboard pages indexable. The safe approach is bilingual metadata for UX and a public marketing/landing route later if organic SEO is required.
- The root layout already sets `metadataBase`, global noindex, and a JSON-LD SoftwareApplication block; a shared helper should keep route metadata aligned with that policy.
- The final route inventory reports metadata declarations on every `page.tsx` route, while `not-found` is covered by a server wrapper because its visible content uses client hooks.
- Production Edge E2E confirms canonical, description, Open Graph, and noindex tags on the protected route set; Arabic inventory movements emits `ar_EG` Open Graph locale.
- The language switcher previously changed the document language without remounting the server layout, allowing stale RTL MUI styles to remain in an English session. A full reload after changing the locale keeps the Drawer, theme direction, and logical content margins synchronized.
