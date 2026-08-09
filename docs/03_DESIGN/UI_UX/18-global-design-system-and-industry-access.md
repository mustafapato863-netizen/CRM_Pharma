# ZainX Global Design System and Industry Access Model

Status: implementation source of truth

## 1. System principles

1. One product language across every industry. Industry colors are contextual accents, never a replacement theme.
2. Every screen is composed from shared page, section, control, table, feedback, and action patterns.
3. Tenant isolation is mandatory. Roles add capabilities inside a tenant; they never weaken tenant ownership.
4. Industry chooses the recommended job-role templates. Explicit capabilities remain the authorization contract.
5. Accessibility is a component invariant: 44px controls, visible focus, semantic labels, RTL logical layout, and reduced motion.

## 2. Token architecture

The implementation uses three layers.

| Layer | Prefix/source | Responsibility | Example |
|---|---|---|---|
| Primitive | `--zx-*`, `src/shared/theme/tokens/*` | Raw brand color, spacing, radius, motion values | `--zx-color-blue-600` |
| Semantic | `--ds-color-*`, MUI palette | Meaning that changes by theme | `--ds-color-surface` |
| Component | `--ds-control-*`, `componentTokens` | Stable component contracts | `--ds-control-height` |

Rules:

- Product components use semantic or component tokens, never raw hex values.
- Light/dark changes happen in the semantic layer.
- Industry accent is used for a badge, chart series, or onboarding context. Primary navigation and actions remain ZainX blue/cyan.
- Density is a documented variant; a local screen must not fight the global height with `!important`.

## 3. Global component contract

| Pattern | Shared component | Required behavior |
|---|---|---|
| Page identity | `AppPageHeader` | One H1, short purpose, actions wrap on mobile |
| Filters | `FilterToolbar` + `ControlGrid` | Header, helper, result count, clear action, responsive controls |
| Operational section | `WorkspaceSurface` | Header/description/actions separated from content |
| Workflow choice | `WorkflowModeSelector` | Keyboard-safe tabs, selected state, permission-disabled state |
| Guidance | `WorkflowNotice` | Icon + title + explanation; never color alone |
| Final action | `WorkflowActionBar` | Summary on the start edge, actions on the end edge, responsive sticky desktop behavior |
| Data | `AppDataGrid` or MUI table contract | 44px+ rows, visible focus, horizontal containment, RTL alignment |
| Status | `StatusChip` | Semantic tone plus text label |
| Empty/error | shared state components | Explain why and provide the next safe action |

### Form anatomy

1. Section title and one-sentence purpose.
2. `ControlGrid` with labels always visible.
3. Contextual guidance directly after the affected controls.
4. Repeatable lines as cards on narrow screens or a contained table on wide screens.
5. `WorkflowActionBar` with validation summary and one primary action.

### Component states

Every interactive component supports default, hover, focus-visible, active, disabled, loading, validation error, and success feedback. Disabled/loading always wins over hover/active styling.

## 4. Industry-aware roles

Industry roles are templates, not hard-coded authorization shortcuts.

```text
Tenant industry
  -> recommended job template
  -> explicit capability map
  -> TenantMembership assignment
  -> tenant or branch data scope
  -> server authorization + PostgreSQL RLS context
```

Examples:

| Industry | Recommended roles |
|---|---|
| Pharmacy | Pharmacy manager, Pharmacist, Cashier, Inventory controller |
| Food manufacturing | Plant manager, Production supervisor, Warehouse operator, Quality reviewer |
| General manufacturing | Plant manager, Production supervisor, Warehouse operator, Operations auditor |
| Wholesale | Wholesale manager, Sales operator, Warehouse operator, Accountant |
| Retail | Store manager, Cashier, Stock controller, Retail auditor |
| Restaurant | Restaurant manager, Front-of-house operator, Kitchen inventory, Accountant |
| General | Operations manager, Operations user, Accountant, Read-only viewer |

The tenant administrator can select a template and optionally expand advanced capability groups. Owner assignment is not available through the ordinary editor.

## 5. Authorization and RLS contract

Effective authorization is:

```text
active user
AND active tenant membership
AND active tenant
AND requested capability = true
AND row.tenantId = current tenant
AND branch rule when the resource supports branch ownership
```

`TenantMembership` owns:

- role hierarchy (`OWNER`, `ADMIN`, `MANAGER`, `OPERATOR`, `VIEWER`)
- industry role template key
- explicit capability JSON
- data scope (`TENANT` or `BRANCH`)
- optional branch assignment

`User.permissions` remains only as a temporary compatibility snapshot. New authorization reads membership permissions.

The migration installs transaction-local PostgreSQL context:

- `app.tenant_id`
- `app.actor_id`
- `app.branch_id`
- `app.access_scope`
- `app.permissions`

Tenant policies are enabled without `FORCE ROW LEVEL SECURITY`. The current owner connection therefore remains compatible. Before switching `DATABASE_URL` to a least-privileged runtime role, every tenant DAL operation must execute inside `withTenantRlsContext`; a missing context then fails closed.

## 6. Migration checklist for remaining screens

- Replace local page headers with `AppPageHeader`.
- Replace filter cards with `FilterToolbar` and `ControlGrid`.
- Replace custom section borders/padding with `WorkspaceSurface`.
- Replace free-form alerts with `WorkflowNotice`.
- Replace local bottom buttons with `WorkflowActionBar`.
- Remove control heights below 44px and raw component hex values.
- Read effective capabilities from the tenant membership.
- Verify EN/AR, light/dark, 360/768/1024/1440 widths, keyboard use, and axe.
