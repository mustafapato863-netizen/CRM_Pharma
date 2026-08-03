# Multi-Industry SaaS Implementation Phases

**Companion document:** [Multi-Industry SaaS Master Plan](./multi-industry-saas-master-plan.md)  
**Purpose:** Convert the strategic direction into an ordered implementation checklist.  
**Rule:** Do not start the next phase until the exit criteria of the current phase are satisfied.

## Current Delivery Status

The first implementation slices of Phases 1, 2, 3, 4, and 5 are now running locally:

- Phase 1 foundation is implemented through migration `20260802203000_tenant_and_core_items`, tenant-aware authentication, scoped core routes/actions, and default-tenant backfill.
- Phase 1 isolation exit coverage now includes temporary two-tenant integration tests for cross-tenant warehouse/item payloads and stock overdraw prevention.
- Phase 2 foundation is implemented through generic item kinds, tracking modes, units/categories, legacy product adapters, automatic item codes, and the `/catalog` workspace.
- Phase 3 foundation is implemented through migration `20260802211949_operations_manufacturing_onboarding`: generic receipt, delivery, transfer, adjustment, and return documents; tenant-scoped warehouse balances; payment records; and the `/operations` workspace.
- Phase 3 hardening first slice is implemented through migration `20260803011000_inventory_counts_schema`: physical count drafts and approval-posted variances, source-document validation for generic returns, and the `/inventory/counts` and `/payments/reconciliation` workspaces.
- Phase 3 order slice is implemented through migration `20260803020000_commercial_orders`: generic purchase and sales orders, multi-line order creation, party/item validation, traceable fulfillment into receipts or deliveries, partial fulfillment quantities, stock protection, and the `/orders` workspace.
- Phase 3 lot-aware count hardening is implemented through migration `20260803030000_inventory_count_lot_tracking`: lot/serial-aware count rows, expiry capture for expiry-tracked items, server-side tracking validation, and lot-preserving approved adjustments.
- Phase 4 manufacturing foundation is implemented with BOMs, production orders, raw-material consumption, finished output, waste movements, yield calculation, quality review, release/rejection, and the `/manufacturing` workspace.
- Phase 5 foundation is implemented with an idempotent industry-template registry, module/category/unit activation, operating modes, tenant setup progress, and the admin-only `/setup` workspace.
- Phase 7 commercial foundation is implemented through migration `20260802233902_saas_commercial_and_audit`: plan catalog, tenant subscriptions and trials, usage counters/events, server-side limits, platform-admin plan/status controls, audit events, and `/subscription` plus `/platform/tenants` workspaces.
- Phase 8 automation foundation is implemented with tenant-scoped server backup export/checksum/audit, safe backup-file validation without destructive browser restore, module-gated navigation, and `npm run release:check`.
- Self-service tenant signup, external billing provider integration, restore drills, load testing, formal security review, and pilot sign-off remain operationally gated.

### Phase 3 Hardening Slice Delivered

- Commercial order creation now accepts multiple unique item lines in one purchase or sales order.
- Fulfillment supports a custom quantity per order line and keeps order status as `PARTIALLY_FULFILLED` until all lines are complete.
- Physical counts expand tracked inventory into lot rows, allow new lot references when needed, and require expiry dates for expiry-tracked items.
- Remaining Phase 3 hardening is limited to richer payment reconciliation history/export and future lot-management refinements.

### Phase 7 Commercial Slice Delivered

- Starter, Growth, and Advanced plan definitions expose tenant-aware limits for users, branches, warehouses, items, production orders, and storage.
- Trial subscriptions are created lazily for legacy tenants and are safe to suspend without deleting business data.
- Platform plan changes synchronize enabled modules and create an immutable audit trail.
- User, item, warehouse, and production-order creation paths enforce limits server-side and record usage events.

## Execution Model

Each phase follows the same delivery loop:

```text
Discover -> Design -> Implement -> Migrate -> Test -> Pilot -> Exit Review
```

Every phase must produce:

- A written decision record.
- Database migration or a documented reason why none is needed.
- Server-side authorization.
- Loading, error, empty, and success states.
- Unit and integration tests for business rules.
- End-to-end coverage for the main user journey.
- Updated English and Arabic copy where the feature is user-facing.
- A rollback or forward-fix plan.
- Updated documentation and release notes.

## Phase Overview

| Phase | Name | Primary outcome | Dependency |
| --- | --- | --- | --- |
| 0 | Baseline and Architecture Audit | Safe starting point and migration map | None |
| 1 | Tenant and Identity Foundation | Isolated company workspaces | Phase 0 |
| 2 | Generic Core Domain | Shared business language and data contracts | Phase 1 |
| 3 | Generic Inventory and Documents | Non-pharmacy operational workflows | Phase 2 |
| 4 | Meat Manufacturing MVP | First validated non-pharmacy industry pack | Phase 3 |
| 5 | Industry Templates and Onboarding | Simple setup for multiple SME industries | Phase 4 |
| 6 | Internal Assistant and Knowledge | Industry-aware internal guidance | Phase 2 |
| 7 | SaaS Commercial Layer | Plans, limits, and platform operations | Phase 1 and Phase 5 |
| 8 | Pilot, Hardening, and Launch | Production-ready multi-industry SaaS | Phases 1-7 |

## Phase 0 - Baseline and Architecture Audit

### Objective

Understand the current pharmacy MVP, freeze the business baseline, and document what is reusable, extendable, or legacy.

### Scope

- Inventory all database tables and relations.
- Inventory all routes, server actions, queries, and permissions.
- Identify pharmacy-specific names, enums, labels, and assumptions.
- Capture current inventory, invoice, ledger, and report totals.
- Record current migration status and backup procedure.
- Measure page performance and database query hotspots.

### Deliverables

- Current-state domain map.
- Pharmacy-specific code inventory.
- Core versus vertical classification for every major entity.
- Data migration mapping table.
- Baseline screenshots and workflow recordings.
- Test data set for pharmacy regression.
- Architecture decision record for tenant strategy.

### Exit Criteria

- Existing pharmacy workflows have named owners and regression tests.
- Every current database table has a migration destination or a documented reason to remain legacy.
- A backup and restore procedure has been tested locally.
- The default tenant migration strategy is approved.
- No new vertical feature is added before this audit is complete.

### Suggested Work Items

- `AUDIT-001` Map current schema ownership.
- `AUDIT-002` Map pharmacy-specific code paths.
- `AUDIT-003` Capture baseline business totals.
- `AUDIT-004` Define tenant isolation threat model.
- `AUDIT-005` Create pharmacy regression checklist.

## Phase 1 - Tenant and Identity Foundation

### Objective

Introduce the SaaS boundary while preserving the current pharmacy user experience.

### Scope

- Add `Tenant`.
- Add `TenantMembership`.
- Add branch or facility scope.
- Add tenant-aware session context.
- Add tenant resolver helpers.
- Add server-side tenant-scoped query helpers.
- Add tenant-aware audit events.
- Keep the current user login flow working.

### Database Work

- Create tenant and membership tables.
- Create one default tenant for existing records.
- Add nullable `tenantId` fields to current tenant-owned tables.
- Backfill all existing records to the default tenant.
- Add indexes before adding strict constraints.
- Add tenant-scoped unique constraints only after validation.

### Application Work

- Add `getTenantContext()` for server components and actions.
- Add `requireTenantAccess()`.
- Add `requireTenantPermission()`.
- Reject requests without an active tenant membership.
- Add tenant context to background jobs and exports.
- Add an admin page for company profile and members.

### Tests

- User can access only an active membership tenant.
- User cannot read another tenant by changing a URL ID.
- User cannot mutate another tenant by changing a form payload.
- Reports and exports remain tenant-scoped.
- Existing pharmacy regression tests still pass.

### Exit Criteria

- Two local test tenants are isolated at the server and database query layers.
- Direct IDOR attempts return a safe authorization error.
- Existing pharmacy data is visible under the default tenant.
- Tenant context is available to every protected route and action.
- Migration row counts match before and after backfill.

### Suggested Work Items

- `TENANT-001` Add tenant schema.
- `TENANT-002` Backfill default tenant.
- `TENANT-003` Add session tenant context.
- `TENANT-004` Add tenant query guards.
- `TENANT-005` Add cross-tenant tests.

## Phase 2 - Generic Core Domain

### Objective

Replace shared pharmacy terminology with a generic business model without breaking legacy workflows.

### Scope

- Generic item model.
- Item kinds and tracking modes.
- Units of measure.
- Categories.
- Warehouses and facilities.
- Generic parties.
- Generic document contracts.
- Module registry and entitlement hooks.

### Target Item Kinds

- `RAW_MATERIAL`.
- `FINISHED_GOOD`.
- `SEMI_FINISHED_GOOD`.
- `CONSUMABLE`.
- `SPARE_PART`.
- `SERVICE`.
- `MEDICINE` as a pharmacy extension.

### Compatibility Rules

- Do not rename or delete the current pharmacy tables in one migration.
- Introduce generic services around the current models first.
- Map legacy Product values to generic item kinds.
- Keep legacy routes behind adapters until their replacements are verified.
- Compare old and new totals before switching writes.

### Tests

- Pharmacy medicine remains searchable and trackable.
- A raw material can be created without pharmacy-specific fields.
- A service item can exist without inventory tracking.
- Lot tracking and expiry tracking are independently configurable.
- Generic item permissions do not expose pharmacy-only fields to other profiles.

### Exit Criteria

- Shared services no longer branch on pharmacy-only item types.
- A non-pharmacy item can be created through the generic contract.
- Legacy pharmacy totals reconcile with generic service totals.
- Module and permission definitions are data-driven enough to add a new pack.

### Suggested Work Items

- `CORE-001` Define generic item contract.
- `CORE-002` Add unit and category models.
- `CORE-003` Add tracking mode.
- `CORE-004` Create legacy-to-core adapter.
- `CORE-005` Add generic module registry.

## Phase 3 - Generic Inventory and Documents

### Objective

Allow a non-pharmacy company to run purchasing, receiving, inventory, sales, returns, and payments.

### Scope

- Warehouses and storage locations.
- Lot and serial tracking.
- Inventory movements.
- Transfers.
- Physical stock counts.
- Adjustments with approval.
- Purchase orders and receipts.
- Sales orders and deliveries.
- Sales and purchase invoices.
- Returns and credit notes.
- Payments and basic receivables/payables.

### Core Workflow

```text
Purchase Order -> Receipt -> Inventory Lot -> Sale Order -> Delivery -> Invoice -> Payment
```

### Business Rules

- Receiving creates or updates traceable inventory.
- Selling cannot exceed available stock unless the tenant explicitly enables backorders.
- Returns reference the original document where possible.
- Adjustments require a reason and the correct approval permission.
- Payments do not silently change invoice totals without an audit event.
- Inventory balances must remain explainable from movements.

### Tests

- Full purchase-to-stock workflow.
- Full sale-to-payment workflow.
- Return and damaged stock workflow.
- Transfer between warehouses.
- Stock count and approved adjustment.
- Lot traceability from receipt to sale.
- Generic reports match ledger and inventory totals.

### Exit Criteria

- A wholesale company can complete its daily operations without pharmacy terminology.
- Documents and inventory are tenant-scoped and auditable.
- Existing pharmacy purchase and sales behavior remains correct.
- All high-risk stock and payment actions are server-side permission checked.

### Suggested Work Items

- `OPS-001` Generic warehouse and location model.
- `OPS-002` Generic stock movement service.
- `OPS-003` Purchase and receipt workflow.
- `OPS-004` Sales and delivery workflow.
- `OPS-005` Returns and adjustments.
- `OPS-006` Payment and reconciliation checks.

## Phase 4 - Meat Manufacturing MVP

### Objective

Validate the platform with a real meat or food manufacturing workflow.

### Scope

- Raw material items.
- Finished goods.
- Recipes and BOMs.
- Production orders.
- Production stages.
- Material consumption.
- Output recording.
- Yield and waste.
- Production lots.
- Quality checks.
- Temperature and release fields.
- Traceability reports.

### MVP Production Workflow

```text
Create BOM
    -> Create Production Order
    -> Reserve or issue raw lots
    -> Record consumption
    -> Record finished output
    -> Record waste and yield
    -> Complete quality checks
    -> Release or reject output lot
```

### Required Production States

```text
DRAFT -> PLANNED -> IN_PROGRESS -> QUALITY_REVIEW -> RELEASED
                                          |
                                          v
                                       REJECTED

Any non-final state -> CANCELLED with a reason
```

### Costing Approach for MVP

- Start with material cost snapshots.
- Store planned quantity and actual quantity.
- Store planned yield and actual yield.
- Store waste quantity and reason.
- Defer full labor and overhead costing until real pilot requirements are known.

### Quality Approach for MVP

- Define configurable quality checks.
- Support pass, fail, pending, and not applicable.
- Require a reviewer to release or reject output where enabled.
- Store readings and notes with the production lot.
- Keep regulatory claims out of product copy until reviewed for the target country.

### Tests

- BOM quantity calculation.
- Unit conversion.
- Raw material consumption.
- Output and yield calculation.
- Waste recording.
- Lot traceability.
- Quality rejection prevents release.
- Cancelled production does not silently alter stock.
- Production permissions and approval thresholds.

### Exit Criteria

- One pilot manufacturer can create, execute, review, and release production.
- Finished output traces back to all consumed input lots.
- Inventory before and after production reconciles.
- The workflow can be enabled without exposing pharmacy-only navigation.

### Suggested Work Items

- `MFG-001` BOM and recipe schema.
- `MFG-002` Production order state machine.
- `MFG-003` Material issue and consumption.
- `MFG-004` Output, yield, and waste.
- `MFG-005` Quality checks and release.
- `MFG-006` Lot traceability report.

## Phase 5 - Industry Templates and Onboarding

### Objective

Make the system easy for a first-time SME user and reduce manual setup.

### Scope

- Industry profile registry.
- Module activation.
- Template seed data.
- Setup wizard.
- Basic and advanced operating modes.
- Import templates.
- Industry-specific navigation.
- Guided first task.
- Help content and quick actions.

### Initial Profiles

#### Pharmacy

- Medicine and farm supply categories.
- Batch and expiry defaults.
- Pharmacy labels and FAQ.
- Optional active ingredient and dosage fields.

#### Food and Meat Manufacturing

- Raw and finished material types.
- BOM and production defaults.
- Quality and lot release defaults.
- Yield and waste fields.

#### Wholesale and Distribution

- Price lists.
- Customer credit settings.
- High-volume purchase and sales navigation.
- Delivery and sales representative fields.

#### General Manufacturing

- BOM.
- Production stages.
- Material issue and output receipt.
- Basic production cost fields.

### Onboarding Flow

1. Company profile.
2. Industry selection.
3. Company size and operating mode.
4. Modules and plan limits.
5. Currency, timezone, and locale.
6. First branch or facility.
7. First warehouse.
8. Import items or use sample data.
9. Invite users.
10. Complete the first guided workflow.

### Exit Criteria

- A new tenant can finish setup without developer intervention.
- Unused modules are hidden or clearly marked as unavailable.
- Template installation is idempotent.
- Template changes do not overwrite tenant-owned records.
- Arabic and English onboarding flows are complete.

### Suggested Work Items

- `ONBOARD-001` Industry profile registry.
- `ONBOARD-002` Module activation and navigation.
- `ONBOARD-003` Template seed data.
- `ONBOARD-004` Setup wizard.
- `ONBOARD-005` Import templates.
- `ONBOARD-006` Guided first workflow.

## Phase 6 - Internal Assistant and Knowledge

### Objective

Make the assistant aware of tenant, industry, route, permissions, and approved internal guidance.

### Scope

- Global, industry, and tenant knowledge scopes.
- Question aggregation.
- Admin review.
- Arabic and English articles.
- Guide images and page links.
- Feedback capture.
- Retrieval ranking.
- Source transparency.
- External provider fallback switch.

### Source Priority

```text
Tenant-approved article
    -> Industry article
    -> Global platform help
    -> Verified FAQ
    -> External provider, only if allowed
```

### Security Rules

- Tenant knowledge never crosses tenant boundaries.
- User role and module permissions are part of retrieval context.
- Secrets and sensitive business data are redacted before external calls.
- External providers are not treated as a source of truth for business actions.
- The assistant must not claim to have performed a mutation unless a server action confirmed it.

### Exit Criteria

- Approved internal articles are returned before external calls.
- Admins can inspect new and repeated questions.
- Articles can be versioned, disabled, and restored.
- Retrieval behavior has Arabic and English evaluation cases.
- The external fallback can be disabled per tenant or globally.

### Suggested Work Items

- `AI-001` Add knowledge scopes.
- `AI-002` Add tenant and industry filters.
- `AI-003` Add feedback UI.
- `AI-004` Add guide asset storage.
- `AI-005` Add retrieval evaluation set.
- `AI-006` Add provider fallback control.

## Phase 7 - SaaS Commercial Layer

### Objective

Operate the application as a commercial SaaS without compromising tenant data or business continuity.

### Scope

- Plans.
- Entitlements.
- Usage counters.
- Trial state.
- Billing provider interface.
- Subscription lifecycle.
- Tenant suspension and recovery.
- Platform admin tools.
- Support diagnostics.

### Initial Plan Shape

| Capability | Starter | Growth | Advanced |
| --- | --- | --- | --- |
| Users | Limited | More users | Custom |
| Branches | 1 | Multiple | Multiple |
| Warehouses | Limited | More warehouses | Custom |
| Inventory | Included | Included | Included |
| Manufacturing | Optional | Included | Advanced |
| Reports | Core | Advanced | Custom |
| Assistant | FAQ | Internal knowledge | Advanced retrieval |
| Support | Standard | Priority | Dedicated |

Exact prices and limits must be validated with market feedback and operating costs.

### Exit Criteria

- Entitlements are enforced on the server.
- Subscription changes do not delete data.
- Trial expiration has a safe read-only or grace-state behavior.
- Platform support actions are audited.
- Usage metrics are tenant-aware.

### Suggested Work Items

- `SAAS-001` Plans and entitlement model.
- `SAAS-002` Usage event model.
- `SAAS-003` Trial lifecycle.
- `SAAS-004` Billing adapter interface.
- `SAAS-005` Platform admin workspace.
- `SAAS-006` Suspension and recovery flow.

## Phase 8 - Pilot, Hardening, and Launch

### Objective

Validate the full product with controlled pharmacy and manufacturing pilots before broad launch.

### Pilot Sequence

1. Existing pharmacy tenant regression.
2. Internal test manufacturing tenant.
3. One real meat or food manufacturing customer.
4. One wholesale or distribution customer.
5. Broader onboarding only after support load is understood.

### Hardening Checklist

- Tenant isolation review.
- Permission review.
- Backup and restore drill.
- Migration rehearsal.
- Production load test.
- Slow query review.
- File upload review.
- AI secret handling review.
- Arabic and English visual QA.
- Mobile and tablet QA.
- Error monitoring and runbook review.

### Exit Criteria

- Critical workflows pass for pharmacy and manufacturing.
- No unresolved critical or high security findings.
- Backups can be restored within the target recovery window.
- Support can diagnose a tenant without direct database editing.
- Release metrics and incident ownership are defined.

## Cross-Phase Release Gates

### Gate A - Data Safety

- Migration tested on a copy of the local database.
- Row counts and financial totals compared.
- Backup exists and restore was verified.

### Gate B - Authorization

- Page access tested.
- Server action access tested.
- Cross-tenant access tested.
- Export scope tested.

### Gate C - UX Quality

- Loading state.
- Empty state.
- Error state.
- Success feedback.
- RTL and LTR.
- Keyboard and focus behavior.
- Responsive layout.

### Gate D - Performance

- Main list pages are paginated.
- Search has an index or documented query plan.
- Reports do not load unbounded rows.
- Heavy exports run asynchronously when needed.

### Gate E - Documentation

- Architecture decision recorded.
- Migration documented.
- User-facing help updated.
- Test evidence recorded.
- Release notes updated.

## Delivery Tracking Template

Use this template for every phase review:

```markdown
## Phase Review: <phase name>

### Scope completed
-

### Scope deferred
-

### Database changes
- Migration:
- Backfill:
- Rollback or forward-fix:

### Tests
- Unit:
- Integration:
- E2E:
- Security:

### Risks
-

### Exit criteria
- [ ]

### Decision
- PASS / HOLD / ROLLBACK
```

## Recommended First Sprint

The first implementation sprint after approving this document should contain only Phase 0 and the beginning of Phase 1:

1. Freeze current pharmacy test data and totals.
2. Produce the current schema ownership map.
3. Define tenant and membership contracts.
4. Add tenant migration in a non-destructive branch.
5. Add a tenant context helper.
6. Write cross-tenant authorization tests before migrating more business tables.

Do not start BOM, production, billing, or new industry UI before tenant boundaries and the core domain contract are approved.
