# Dependency Policy

## Runtime Baseline

- Node.js: `24.15.0` (see `.nvmrc`).
- npm: `11.12.1` or a compatible npm 11 release.
- Next.js and `eslint-config-next` must stay on the same major and preferably the same patch line.

## Install Rules

- Use `npm ci` in CI and production when the lockfile is authoritative.
- Use `npm install` only when intentionally changing dependencies.
- Review the complete `package.json` and lockfile diff after every install.
- Do not commit generated `node_modules` content.

## Update Rules

- Patch updates: monthly, after lint, typecheck, tests, and build.
- Minor updates: isolated branch with release notes and regression checks.
- Major updates: separate ADR, migration notes, and full browser regression.
- Security updates: assess the vulnerable path first; avoid `npm audit fix --force` without an explicit compatibility review.

## Current UI Policy

- MUI is the operational application UI foundation.
- Emotion remains because it is part of the MUI styling runtime.
- MUI DataGrid remains behind `src/shared/ui/app-data-grid.tsx` for display grids.
- Tailwind/shadcn are not active dependencies for the operational application.

## Current State and Server State

- React local state and URL state are preferred for local UI state.
- Server Actions and Server Components are preferred for server mutations and initial data.
- React Query is not installed currently; add it only for a measured use case such as polling or optimistic client cache.
- Zustand is not installed; add a global store only when the state cannot be represented by URL, server state, or local component state.
