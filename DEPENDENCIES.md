# Dependencies

This file describes the runtime dependencies that are actually present in `package.json`. The operational UI currently uses MUI; Tailwind and shadcn are not active application dependencies.

| Package | Purpose |
|---|---|
| `next`, `react`, `react-dom` | App Router framework and UI runtime |
| `next-auth` | Credentials authentication and JWT sessions |
| `@mui/material`, `@mui/icons-material`, `@mui/material-nextjs` | UI components, icons, and App Router styling integration |
| `@mui/x-data-grid` | Operational data grids |
| `@emotion/react`, `@emotion/styled` | MUI styling runtime |
| `@prisma/client`, `prisma`, `@prisma/adapter-pg`, `pg` | PostgreSQL access, schema, migrations, and driver adapter |
| `react-hook-form`, `zod`, `@hookform/resolvers` | Form state and validation |
| `next-intl` | Arabic/English localization |
| `date-fns` | Date formatting and comparison |
| `exceljs` | User-requested XLSX exports, loaded dynamically |
| `bcrypt` | Password hashing and verification |
| `@playwright/test` | Browser smoke and end-to-end tests |
| `vitest`, `jsdom`, Testing Library | Unit, integration, and component test infrastructure |
| `@next/bundle-analyzer` | Optional bundle analysis when `ANALYZE=true` |

## Removed During Optimization

- `zustand`: no source usage.
- `framer-motion`: no source usage.
- `@tanstack/react-query`: global provider existed without query usage.
- `@supabase/ssr` and `@supabase/supabase-js`: authentication helpers were unused after the NextAuth-only middleware cleanup.
- `@auth/prisma-adapter`: no source usage; the app currently uses credentials with JWT sessions.

## Rules

See [DEPENDENCY_POLICY.md](docs/01_PROJECT/DEPENDENCY_POLICY.md) for installation, update, and compatibility rules.
