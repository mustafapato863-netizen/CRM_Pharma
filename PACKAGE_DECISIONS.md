# Package Decisions

## Current Decisions

### MUI for the operational UI

MUI remains the application UI foundation because it is used across the existing workspaces, supports the current RTL theme, and provides the DataGrid needed by inventory workflows. Replacing it is not part of the current optimization.

### MUI DataGrid behind a shared wrapper

Display grids use `src/shared/ui/app-data-grid.tsx`. Advanced manufacturing requirements will be evaluated later against MUI X Pro/Premium and TanStack Table in [ADR-MUI-DATAGRID.md](docs/01_PROJECT/ADR-MUI-DATAGRID.md).

### NextAuth for the current session flow

NextAuth remains the only authentication runtime in the current application. A future Auth.js or SaaS membership migration must be planned separately from dependency cleanup.

### React Hook Form and Zod

The current forms already use React Hook Form with Zod validation. This remains the default for new forms.

### PostgreSQL and Prisma

The data is relational and transaction-heavy, so PostgreSQL and Prisma remain the database foundation. Multi-tenancy changes require separate schema and migration planning.

### ExcelJS

ExcelJS remains for XLSX output, but every workbook function dynamically imports it so normal workspace navigation does not pay the export cost.

### No global client store by default

The current codebase does not need Zustand or React Query globally. Prefer local state, URL state, Server Components, and Server Actions. Add a client cache or global store only for a documented use case.

## Rejected for the Current Phase

- A full MUI replacement with Tailwind, shadcn, or Ant Design.
- Redux for current local UI state.
- Axios when native fetch and Server Actions are sufficient.
- A microservice split before the modular monolith has clear scaling evidence.
- Bulk major-version upgrades without an isolated compatibility branch.
