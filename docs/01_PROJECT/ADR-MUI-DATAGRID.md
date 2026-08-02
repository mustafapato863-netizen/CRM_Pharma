# ADR: Data Grid Foundation

**Status:** Accepted for current product phase
**Date:** 2026-08-01

## Decision

Keep `@mui/x-data-grid` as the current grid engine and expose display-grid usage through `src/shared/ui/app-data-grid.tsx`.

Do not migrate to another grid library until the manufacturing requirements are documented and the decision is reviewed.

## Context

The application already uses MUI heavily across products, batches, parties, inventory, ledger, expiry, and reports. Replacing the grid now would create a large visual and behavior regression surface.

The shared wrapper now carries the row type through `GridValidRowModel`, so feature code can retain strong row/column typing without importing the styling policy repeatedly.

## Options

| Option | Cost | Flexibility | Development speed | Fit now |
|---|---|---|---|---|
| MUI DataGrid Community | MIT/free | Medium | Highest | Yes |
| MUI X Pro/Premium | Commercial | High | High | Revisit for manufacturing |
| TanStack Table + virtualization | Engineering time | Highest | Lowest initially | Revisit if licensing is rejected |

## Revisit Triggers

Reopen this decision when manufacturing requirements require multiple advanced features such as:

- BOM tree data and expandable hierarchy.
- Row grouping and aggregation.
- Column/row pinning.
- Clipboard paste or advanced Excel workflows.
- Virtualized datasets larger than current operational pages.

## Constraints

- Do not pass raw MUI styling policy through every feature.
- Do not force editable grids through `AppDataGrid` until an editable wrapper exists.
- Keep pagination, sorting, locale, density, and empty state consistent.
- Measure bundle and interaction performance before choosing a new engine.
