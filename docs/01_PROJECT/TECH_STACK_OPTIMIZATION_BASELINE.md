# Technology Optimization Baseline

**Captured:** 2026-08-01
**Working tree:** existing UI changes preserved; no files were reverted.

## Runtime

| Item | Value |
|---|---|
| Node.js | v24.15.0 |
| npm | 11.12.1 |
| Next.js | 15.5.19 |
| React | 19.2.7 |
| TypeScript | 6.0.3 |

## Verification

| Command | Result |
|---|---|
| `npm run lint` | PASS |
| `npm run build` | PASS, verified before execution session |
| `npm test` | PLACEHOLDER: prints `No tests configured yet` |

## Route First Load JavaScript

| Route | Size |
|---|---:|
| Shared | 102 kB |
| `/dashboard` | 184 kB |
| `/products` | 635 kB |
| `/batches` | 637 kB |
| `/parties` | 633 kB |
| `/ledger` | 641 kB |
| `/reports` | 470 kB |

## Dependency Snapshot

- MUI is used across the application and remains the UI foundation.
- `@mui/x-data-grid` is used in core operational workspaces.
- `zustand` and `framer-motion` have no source imports.
- Supabase utilities are present alongside the active NextAuth flow.
- React Query is provided globally without feature query hooks.
- ExcelJS is statically imported by multiple export utilities.

## Baseline Risks

- Middleware combines Supabase session refresh with NextAuth JWT validation.
- The test script is not a real test runner.
- `eslint-config-next` major version 16 is paired with Next.js major version 15.
- Existing workspaces include several very large Client Components.

## Post-PERF-01 Comparison

| Route | Baseline | After ExcelJS lazy loading |
|---|---:|---:|
| `/products` | 635 kB | 381 kB |
| `/batches` | 637 kB | 383 kB |
| `/parties` | 633 kB | 379 kB |
| `/ledger` | 641 kB | 387 kB |
| `/reports` | 470 kB | 216 kB |
