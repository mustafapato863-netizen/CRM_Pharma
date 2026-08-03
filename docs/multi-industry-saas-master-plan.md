# Multi-Industry SaaS Master Plan

**Status:** Strategic reference and implementation source of truth  
**Product direction:** Transform the current pharmacy-focused CRM into a configurable SaaS operations platform for small and medium-sized businesses.  
**Primary pilot industry:** Meat and food manufacturing.  
**Current repository:** Next.js App Router, Prisma, PostgreSQL, MUI, NextAuth, and next-intl.

**Execution companion:** [Implementation Phases](./implementation-phases.md)

> This document describes the target product and the ordered implementation path. It separates the reusable platform core from industry-specific modules so new industries can be added without copying the application or breaking existing customers.

## 1. Executive Summary

The product should evolve as:

```text
SaaS Platform Core
    + Generic Business Operations
        + Industry Pack: Pharmacy
        + Industry Pack: Food and Meat Manufacturing
        + Industry Pack: General Manufacturing
        + Industry Pack: Wholesale and Distribution
        + Industry Pack: Restaurants and Other SMEs
```

The application must not become a large collection of industry-specific conditionals. The correct structure is a stable core with independently activated modules, industry templates, configurable workflows, and a tenant-aware data model.

The first strategic goal is not to support every industry at once. The first goal is to prove that one reusable core can support the existing pharmacy workflow and one non-pharmacy workflow, starting with meat manufacturing.

## 2. Product Vision

### Vision

Provide small and medium-sized companies with an easy operational system that can be configured for their industry without ERP-level complexity.

### Product Promise

- A new company can start in less than 15 minutes.
- A first-time user can complete a core task without technical training.
- Each industry sees only the workflows it needs.
- Every important business record has traceability and an audit history.
- Companies can begin with a simple plan and activate advanced modules later.
- Internal AI guidance is grounded in the company's approved knowledge.

### Target Customers

- Independent pharmacies and pharmacy groups.
- Food and meat processing workshops and factories.
- Small manufacturers.
- Wholesale and distribution businesses.
- Restaurants and central kitchens.
- Other inventory-led SMEs that do not need a full enterprise ERP.

### Non-Goals for the First SaaS Release

- Building a complete ERP for every regulated industry.
- Replacing specialized accounting, payroll, or laboratory systems.
- Supporting every country-specific tax or food regulation on day one.
- Allowing unrestricted custom code inside tenant workflows.
- Publishing AI-generated answers without administrator approval.

## 3. Current State and Constraints

### Current Technology

- Next.js App Router and React.
- TypeScript.
- Prisma ORM and PostgreSQL.
- NextAuth authentication.
- MUI-based interface.
- next-intl with Arabic RTL and English LTR support.
- Existing inventory, batches, parties, invoices, ledger, reports, backup, and assistant features.

### Current Product Bias

The current codebase is still pharmacy-oriented in several places:

- Product types contain pharmacy-specific values.
- Product, batch, expiry, and FAQ terminology assumes pharmacy operations.
- Branding and metadata use Pharmacy CRM language.
- Permissions and navigation are organized around the current pharmacy MVP.
- Some UI and assistant content is hardcoded for pharmacy workflows.

### Constraints

- Existing pharmacy data must not be deleted.
- Existing users should continue to log in and use the current workflows during migration.
- The initial SaaS version must remain understandable for small businesses.
- The current stack is appropriate and should not be replaced without measured evidence.
- Database changes must use forward migrations and compatibility steps.

## 4. Guiding Principles

### 4.1 Core Before Verticals

Build reusable business primitives first. Industry-specific functionality must depend on the core, never the opposite.

### 4.2 Configuration Before Duplication

Use tenant settings, industry templates, feature flags, custom fields, and workflow configuration instead of duplicating pages for each industry.

### 4.3 Explicit Module Boundaries

Each module owns its business rules and exposes services or actions to other modules. Reports and AI may read approved data but must not silently mutate operational records.

### 4.4 Safe Defaults

A small company should receive a safe, simple workspace. Advanced manufacturing, quality, cost, and integration features should be opt-in.

### 4.5 Single Source of Truth

An item, lot, party, document, payment, and production record should be created once and referenced everywhere else.

### 4.6 Tenant Isolation by Design

Every tenant-owned record must be scoped by tenant context at the server boundary. Tenant isolation must not depend on UI filtering.

### 4.7 Human Approval for Knowledge

The assistant can collect questions and suggest knowledge candidates automatically. Internal answers become active only after review and approval.

### 4.8 Incremental Delivery

Each phase must produce a usable product increment with migrations, tests, documentation, and rollback considerations.

## 5. Target Product Architecture

```mermaid
flowchart TB
    subgraph ControlPlane["SaaS Control Plane"]
        Tenants["Tenants and Companies"]
        Plans["Plans and Entitlements"]
        PlatformAdmin["Platform Admin"]
        Billing["Billing and Usage"]
    end

    subgraph Workspace["Tenant Workspace"]
        Identity["Users, Roles, Permissions"]
        Settings["Tenant Settings and Industry Profile"]
        Core["Core Operations"]
        Documents["Purchases, Sales, Payments"]
        Reports["Reports and Audit"]
        Assistant["Tenant Knowledge and AI Guide"]
    end

    subgraph Verticals["Industry Packs"]
        Pharmacy["Pharmacy"]
        Food["Food and Meat Manufacturing"]
        Manufacturing["General Manufacturing"]
        Wholesale["Wholesale and Distribution"]
    end

    ControlPlane --> Workspace
    Identity --> Core
    Settings --> Core
    Core --> Documents
    Core --> Reports
    Core --> Assistant
    Core --> Verticals
    Settings --> Verticals
    Plans --> Workspace
```

### 5.1 Architectural Layers

#### Platform Layer

Responsible for tenant lifecycle, authentication, subscription plans, feature entitlements, localization, audit, notifications, and platform administration.

#### Core Business Layer

Responsible for items, units, locations, warehouses, lots, inventory movements, parties, documents, payments, files, and shared workflow primitives.

#### Industry Layer

Responsible for pharmacy, food manufacturing, general manufacturing, distribution, and other domain-specific concepts.

#### Presentation Layer

Responsible for navigation, responsive UI, forms, tables, dashboards, onboarding, empty states, loading states, and industry-aware content.

#### Intelligence Layer

Responsible for knowledge retrieval, assistant guidance, question analytics, feedback, recommendations, and future automation. It must respect tenant, user, and module permissions.

## 6. Target Domain Model

### 6.1 Tenant and Organization Model

```text
Tenant
  - id
  - legalName
  - displayName
  - industryProfile
  - country
  - currency
  - timezone
  - locale
  - status

TenantMembership
  - tenantId
  - userId
  - roleId
  - branchScope
  - isActive

Branch / Facility
  - tenantId
  - name
  - type
  - address
  - timezone
  - isActive
```

The current application should initially migrate the existing pharmacy installation into one default tenant. This preserves existing behavior while creating the boundary needed for future companies.

### 6.2 Generic Item Model

Replace the pharmacy assumption of `Product` with a generic item concept. The final model should support:

- Raw material.
- Finished good.
- Semi-finished good.
- Consumable.
- Spare part.
- Service.
- Medication as a pharmacy-specific item extension.

Recommended item fields:

- `tenantId`.
- `code`.
- `name` and localized names.
- `itemKind`.
- `categoryId`.
- `baseUnitId`.
- `trackingMode` such as none, lot, serial, or expiry.
- `isPurchasable`.
- `isSellable`.
- `isManufacturable`.
- `isActive`.
- `customAttributes` only for controlled tenant-specific fields.

### 6.3 Inventory Model

Core inventory records should include:

- `Warehouse`.
- `StorageLocation`.
- `Lot`.
- `InventoryBalance` or a derived balance service.
- `InventoryMovement`.
- `InventoryReservation` for future production and order workflows.
- `StockCount` for physical counting.
- `AdjustmentReason`.

Inventory quantities must always be explainable through movements, production consumption, purchases, sales, returns, damage, transfers, or approved adjustments.

### 6.4 Business Documents

Use a generic document model only where the business rules are genuinely shared. Specialized document lines may be extended by module-specific data.

Core document types:

- Purchase order.
- Goods receipt.
- Sales order.
- Delivery note.
- Sales invoice.
- Purchase invoice.
- Credit note or return.
- Payment.

The application should distinguish operational documents from financial documents. A small company may use only purchases, sales, and payments at first.

### 6.5 Manufacturing Model

Manufacturing must be a separate bounded context with these core records:

- `BillOfMaterial`.
- `BillOfMaterialLine`.
- `ProductionOrder`.
- `ProductionStage`.
- `MaterialConsumption`.
- `ProductionOutput`.
- `ScrapRecord`.
- `QualityCheck`.
- `ProductionCostSnapshot`.
- `TraceabilityLink`.

### 6.6 Knowledge Model

The assistant knowledge model must include:

- Tenant-specific articles.
- Industry-template articles.
- Global platform articles.
- Question aggregates.
- Question variants.
- Feedback.
- Guide assets.
- Approval history.
- Version and status.

Retrieval must filter by tenant and permitted industry scope before ranking content.

## 7. Module Map

| Module | Scope | First release priority |
| --- | --- | --- |
| Identity and Tenant | Login, memberships, roles, tenant context | P0 |
| Settings and Localization | Currency, timezone, language, industry profile | P0 |
| Items and Catalog | Generic item, category, units, pricing basics | P0 |
| Warehouses and Inventory | Lots, balances, movements, transfers, counts | P0 |
| Parties | Customers, suppliers, shared accounts | P0 |
| Purchases | Orders, receipts, supplier invoices | P0 |
| Sales | Orders, delivery, sales invoices | P0 |
| Payments and Ledger | Receivables, payables, payments | P1 |
| Reporting and Audit | Operational reports and history | P1 |
| Manufacturing | BOM, production, yield, scrap, quality | P1 |
| Pharmacy Pack | Medicine-specific data and workflows | P1 |
| Food Pack | Meat and food-specific workflows | P1 |
| Assistant and Knowledge | Internal guide, analytics, approved articles | P1 |
| Billing and Entitlements | Plans, limits, usage, subscription status | P2 |
| Integrations | Accounting, POS, shipping, barcode, sensors | P2 |

## 8. Meat and Food Manufacturing MVP

### 8.1 Target Workflow

```text
Purchase raw material
    -> Receive and inspect
    -> Assign lot and storage location
    -> Create production order
    -> Consume raw materials
    -> Record output and waste
    -> Perform quality checks
    -> Store finished lots
    -> Sell and trace the finished lot
```

### 8.2 Required Concepts

- Raw material lots.
- Finished product lots.
- Production date.
- Best-before or expiry date.
- Supplier and source reference.
- Weight and unit conversion.
- Yield percentage.
- Waste and reason.
- Temperature readings.
- Quality checks.
- Quarantine and release status.
- Traceability from finished output back to consumed raw material.

### 8.3 Production Order States

```text
DRAFT -> PLANNED -> IN_PROGRESS -> QUALITY_REVIEW -> RELEASED
                                          |
                                          v
                                       REJECTED

Any non-final state -> CANCELLED with a required reason
```

State transitions must be server-side, permission-checked, auditable, and idempotent.

### 8.4 Meat Manufacturing MVP Exclusions

- Full HACCP certification management.
- IoT sensor streaming.
- Complex multi-site planning.
- Advanced finite-capacity scheduling.
- Automated regulatory reporting for every country.
- Payroll and workforce management.

These can be added after validating the core workflow with a real pilot customer.

## 9. Industry Pack Design

Every industry pack should define:

- Profile metadata.
- Enabled modules.
- Default navigation.
- Default roles.
- Required fields.
- Item kinds.
- Document templates.
- Workflow states.
- Reports.
- FAQ and assistant knowledge.
- Seed categories and units.
- Import templates.

### Pharmacy Pack

- Medicine and farm supply item extensions.
- Batch and expiry emphasis.
- Pharmacy-specific labels and reports.
- Optional active ingredient, dosage, strength, and prescription fields.

### Food and Meat Pack

- Raw and finished material types.
- BOM and production orders.
- Yield, waste, quality, and temperature fields.
- Lot release and quarantine workflow.

### Wholesale Pack

- High-volume purchasing and sales.
- Price lists.
- Customer credit limits.
- Delivery and sales representative fields.

### General Manufacturing Pack

- BOM.
- Work centers.
- Production stages.
- Material issue and output receipt.
- Cost snapshots.

## 10. Configuration Strategy

Configuration should be divided into four levels:

### Global Platform Configuration

Controlled by platform administrators. Examples: supported locales, module registry, plan definitions, global legal text.

### Industry Template Configuration

Maintained by the product team. Examples: default categories, units, workflows, labels, reports, and assistant articles.

### Tenant Configuration

Maintained by tenant administrators. Examples: company name, branches, thresholds, document numbering, custom fields, and enabled modules within the plan.

### User Preferences

Maintained by individual users. Examples: language, theme, table density, saved filters, and notification preferences.

Tenant users must not be able to change global platform rules or security settings.

## 11. Multi-Tenant Data Rules

### Mandatory Rules

- Every tenant-owned table includes `tenantId`.
- Every server query receives tenant context from the authenticated session.
- Every mutation validates tenant ownership before write.
- IDs must never be trusted as sufficient authorization.
- Reports and exports must apply tenant scope before aggregation.
- Assistant retrieval must apply tenant scope before ranking.
- Background jobs must carry tenant context explicitly.
- Unique constraints must be reviewed for tenant scope.

### Tenant-Scoped Uniqueness

Most business identifiers should be unique within a tenant, not globally:

- Item code.
- Party code.
- Invoice number.
- Batch number when appropriate.
- Document reference.

Global uniqueness should be reserved for platform identifiers such as user email where the product explicitly requires it.

## 12. Migration Strategy from the Current Pharmacy MVP

### Phase A: Compatibility Foundation

- Create the default tenant for the current pharmacy installation.
- Add tenant context to the authenticated session.
- Add tenant scope helpers to server actions and queries.
- Do not change user-facing terminology yet.

### Phase B: Additive Columns

- Add nullable `tenantId` columns to current tenant-owned tables.
- Backfill all existing rows to the default tenant.
- Add indexes and constraints after backfill validation.
- Keep legacy columns and model names temporarily.

### Phase C: Generic Layer

- Introduce generic item and document services.
- Add adapters that map legacy products and invoices to the new services.
- Keep existing routes working through compatibility adapters.

### Phase D: Dual Read and Verification

- Read through the generic service while comparing legacy results in non-production diagnostics.
- Compare counts, totals, balances, inventory quantities, and report outputs.
- Resolve mismatches before changing writes.

### Phase E: Dual Write if Required

- Write to the new model and legacy model only when a reliable transaction boundary exists.
- Record migration diagnostics.
- Avoid dual writes for data that can be derived safely.

### Phase F: Route and UI Migration

- Move shared pages to generic terminology.
- Enable pharmacy labels through the pharmacy pack.
- Remove legacy code only after a documented verification period.

### Migration Safety Requirements

- No destructive reset.
- Backup before every production migration.
- Migration count and row count checks.
- Financial total comparison.
- Inventory balance comparison.
- Rollback or forward-fix procedure documented before deployment.

## 13. UX and Onboarding Plan

### First-Run Wizard

1. Create company.
2. Select industry.
3. Select company size and operating mode.
4. Select modules.
5. Configure currency, timezone, and language.
6. Create the first warehouse or facility.
7. Import items or use sample data.
8. Invite users and assign roles.
9. Complete the first guided task.

### Progressive Disclosure

- Basic mode shows the most common actions.
- Advanced mode reveals production, quality, cost, and audit details.
- Every advanced feature has a short explanation.
- Empty states should explain the next action, not only say that data is missing.
- The system should suggest setup tasks based on the selected industry.

### Shared UX Standards

- Consistent spacing, typography, and color tokens.
- Stable table actions and filter placement.
- Clear status chips and state transitions.
- Responsive behavior for tablets and small screens.
- Full RTL and LTR support.
- Keyboard-accessible forms and dialogs.
- No unexplained technical terms in first-run flows.

## 14. Permissions and Roles

### Platform Roles

- Platform owner.
- Platform support administrator.
- Billing administrator.
- Read-only platform auditor.

### Tenant Roles

- Tenant owner.
- Tenant administrator.
- Operations manager.
- Inventory operator.
- Sales operator.
- Production operator.
- Quality reviewer.
- Finance user.
- Auditor.
- Viewer.

### Permission Structure

Permissions should combine:

- Module permission.
- Action permission.
- Resource scope.
- Branch or facility scope.
- Approval threshold.

Example:

```text
production.order.create
production.order.approve
quality.check.release
inventory.movement.create
inventory.adjustment.approve
finance.payment.create
assistant.knowledge.approve
```

The permission model must be enforced in server actions, queries, exports, and background jobs. Hiding a navigation item is not authorization.

## 15. Workflow and State Standards

Every important workflow needs:

- Explicit states.
- Allowed transitions.
- Required fields per transition.
- Permission per transition.
- Audit event per transition.
- Idempotent command handling.
- Error and cancellation path.
- Clear user-facing status.

Shared workflow patterns:

- Draft.
- Submitted.
- Approved.
- In progress.
- Completed.
- Rejected.
- Cancelled.

Do not let generic CRUD updates bypass business transitions for production, quality release, payments, or inventory adjustments.

## 16. Assistant and Internal Knowledge Strategy

### Source Priority

1. Tenant-approved knowledge.
2. Industry-pack knowledge.
3. Global platform help.
4. Verified static FAQ.
5. External provider as an explicit last resort.

### Context Sent to Retrieval

- Tenant ID.
- Industry profile.
- Current route.
- User role and permissions.
- Enabled modules.
- Locale.
- Approved article status.

### Knowledge Governance

- Questions are sanitized before storage.
- Similar questions are grouped.
- Admins review new candidates.
- Articles are versioned.
- Articles can be disabled or rolled back.
- Answer sources are visible to administrators.
- Sensitive operational data is not sent to external providers by default.

### Future Retrieval Improvements

- PostgreSQL full-text search.
- Trigram matching for spelling variations.
- Embeddings only after the knowledge corpus is large enough.
- Retrieval evaluation set for Arabic and English.
- Tenant-specific assistant analytics.
- Guide images and contextual links.

## 17. SaaS Platform Requirements

### Subscription and Entitlements

Plans should define:

- Maximum users.
- Maximum branches or facilities.
- Maximum warehouses.
- Storage quota.
- Enabled modules.
- Report limits.
- Assistant capabilities.
- API and integration limits.

Entitlements must be checked server-side and cached carefully. A plan limitation must produce a helpful upgrade message, not a broken page.

### Operational Infrastructure

- PostgreSQL backups and restore verification.
- Scheduled jobs for reports, notifications, and cleanup.
- Centralized error tracking.
- Structured application logs.
- Tenant-aware metrics.
- Health checks.
- Migration visibility.
- Rate limiting for authentication and AI requests.

### File and Asset Storage

Guide images, documents, and imports should use an object storage abstraction rather than storing large binary data directly in PostgreSQL. The database stores metadata, ownership, tenant scope, and access policy.

## 18. Security and Compliance Baseline

- Strong password hashing and session protection.
- Secure secrets only on the server.
- No API keys in local storage for the final SaaS version.
- Tenant isolation tests for every protected data path.
- Server-side authorization for every mutation.
- Input validation with clear error messages.
- Safe file type and size checks.
- Audit logs for sensitive actions.
- PII redaction in assistant questions and logs.
- No cross-tenant exports.
- Rate limits for public and expensive actions.
- Regular dependency and vulnerability review.

Food and meat customers may have local regulatory requirements. The product should provide traceability and quality primitives but must not claim regulatory certification without a country-specific compliance review.

## 19. Engineering Architecture Rules

### Recommended Code Organization

```text
src/
  app/
  platform/
    tenancy/
    auth/
    entitlements/
    audit/
  core/
    items/
    inventory/
    parties/
    documents/
    payments/
  modules/
    pharmacy/
    food-manufacturing/
    general-manufacturing/
    wholesale/
  features/
    assistant/
    reports/
  shared/
    ui/
    config/
    i18n/
```

The current feature folders can be migrated gradually. Do not perform a large directory rewrite without a concrete boundary and test coverage.

### Server-Side Rules

- Queries must accept tenant context.
- Actions must validate input and permissions.
- Domain services own business rules.
- Pages orchestrate data and presentation only.
- Reports should use read models or optimized queries when needed.
- External integrations must be behind provider interfaces.

### Database Rules

- Prefer additive migrations.
- Add indexes based on real query patterns.
- Use transactions for state transitions.
- Avoid storing derived balances as the only source of truth.
- Keep historical records immutable where possible.
- Use explicit status enums for critical workflows.

## 20. Ordered Implementation Roadmap

### Phase 0 - Architecture Audit and Baseline

**Purpose:** Confirm the current pharmacy MVP boundaries before changing production data.

**Deliverables:**

- Hardcoded pharmacy inventory.
- Current route and permission map.
- Current database ownership map.
- Migration inventory.
- Performance baseline.
- Data quality report.

**Acceptance criteria:**

- Every current table has an owner and migration plan.
- Every pharmacy-specific field is tagged as core, extension, or legacy.
- No migration starts without a backup and row-count plan.

### Phase 1 - Tenant and Identity Foundation

**Purpose:** Add the SaaS boundary without changing the existing user workflow.

**Deliverables:**

- Tenant and membership models.
- Default tenant for existing data.
- Tenant-aware session context.
- Server-side tenant scope helpers.
- Tenant-aware audit events.
- Admin-only tenant settings.

**Acceptance criteria:**

- Existing pharmacy users continue to work.
- A second test tenant cannot read the first tenant data.
- Direct ID access is blocked across tenants.

### Phase 2 - Generic Core Data Model

**Purpose:** Replace pharmacy assumptions in shared operations.

**Deliverables:**

- Generic item model or compatibility service.
- Item kinds and tracking modes.
- Generic units and categories.
- Generic warehouse and facility concepts.
- Generic business documents.
- Updated permissions and navigation registry.

**Acceptance criteria:**

- Pharmacy workflows produce identical totals before and after migration.
- A generic raw material can be created without pharmacy fields.
- Shared inventory code does not branch on pharmacy-only values.

### Phase 3 - Generic Inventory and Documents

**Purpose:** Make purchasing, sales, stock, and payments usable by any inventory-led SME.

**Deliverables:**

- Generic purchase and sales flows.
- Lot and serial tracking options.
- Transfers and stock counts.
- Returns and adjustments.
- Price lists and document numbering.
- Generic reports.

**Acceptance criteria:**

- A non-pharmacy company can complete purchase, receive, sell, return, and payment flows.
- All balances and movements remain auditable.

### Phase 4 - Manufacturing MVP

**Purpose:** Support a real small meat or food manufacturer.

**Deliverables:**

- BOM and recipe management.
- Production orders.
- Material consumption.
- Output, yield, and waste.
- Lot traceability.
- Quality checks and release state.
- Production reports.

**Acceptance criteria:**

- A pilot customer can trace finished output back to input lots.
- Stock quantity before and after production reconciles.
- Rejected and cancelled production cannot silently change stock.

### Phase 5 - Industry Templates and Onboarding

**Purpose:** Make the product simple for a first-time SME user.

**Deliverables:**

- Industry profile registry.
- Setup wizard.
- Pharmacy template.
- Food and meat template.
- Wholesale template.
- Import templates.
- Basic and advanced modes.

**Acceptance criteria:**

- New tenants see only relevant navigation by default.
- First-run setup can be completed without developer support.
- Template changes do not mutate existing tenant data unexpectedly.

### Phase 6 - Assistant and Knowledge Expansion

**Purpose:** Make guidance industry-aware and increasingly independent of external agents.

**Deliverables:**

- Tenant and industry knowledge scopes.
- Question analytics.
- Admin approval workflow.
- Contextual links and guide images.
- Arabic and English article management.
- Retrieval evaluation set.
- External provider kill switch.

**Acceptance criteria:**

- Approved internal answers are returned before external calls.
- No article crosses tenant scope.
- External fallback can be disabled safely.

### Phase 7 - SaaS Commercial Layer

**Purpose:** Make the product operable as a commercial SaaS.

**Deliverables:**

- Plans and entitlements.
- Usage counters.
- Trial lifecycle.
- Billing integration boundary.
- Tenant suspension and recovery.
- Platform admin console.
- Operational monitoring.

**Acceptance criteria:**

- Limits are enforced server-side.
- Subscription changes do not delete business data.
- Support administrators can diagnose a tenant without bypassing audit.

### Phase 8 - Pilot, Hardening, and Release

**Purpose:** Validate the product with real customers before broad launch.

**Deliverables:**

- Pharmacy pilot migration.
- Meat manufacturing pilot.
- User onboarding sessions.
- Performance and security review.
- Backup and restore drill.
- Production runbook.
- Support and incident process.

**Acceptance criteria:**

- Pilot users complete their primary workflows.
- Critical defects are resolved.
- Tenant isolation and backup restoration are verified.
- Release metrics are measurable.

## 21. Delivery Epics and Backlog

### EPIC-001 Tenant Context

- Create tenant model.
- Add default tenant migration.
- Add membership model.
- Add tenant resolver.
- Add tenant-scoped Prisma query helpers.
- Add cross-tenant integration tests.

### EPIC-002 Generic Catalog

- Define item kinds.
- Define unit model.
- Define category model.
- Add item tracking mode.
- Map legacy Product to generic Item.
- Update search and exports.

### EPIC-003 Generic Inventory

- Add warehouse and location scope.
- Add lot tracking policy.
- Add transfers.
- Add stock count workflow.
- Add adjustment approval.
- Add inventory reconciliation report.

### EPIC-004 Generic Documents

- Normalize purchase document.
- Normalize sales document.
- Separate receipt from invoice.
- Add document numbering per tenant.
- Add common line and tax abstraction.
- Add return and credit workflows.

### EPIC-005 Manufacturing

- Add BOM.
- Add production order.
- Add material consumption.
- Add output and yield.
- Add waste.
- Add quality review.
- Add traceability report.

### EPIC-006 Industry Profiles

- Create profile registry.
- Create feature entitlement map.
- Create default navigation.
- Create template seed data.
- Create onboarding wizard.
- Create profile-specific help content.

### EPIC-007 Assistant Intelligence

- Add knowledge scopes.
- Add tenant filter.
- Add industry filter.
- Add article approval and versioning.
- Add question clustering.
- Add feedback controls.
- Add retrieval evaluation.
- Add provider fallback switch.

### EPIC-008 SaaS Operations

- Add plans.
- Add quotas.
- Add usage events.
- Add trial state.
- Add billing provider interface.
- Add platform admin dashboard.
- Add tenant support tools.

## 22. Testing Strategy

### Unit Tests

- Domain calculations.
- Yield and waste calculations.
- Unit conversion.
- Permission predicates.
- Workflow transitions.
- Search ranking.
- Tenant context helpers.

### Integration Tests

- Prisma migrations.
- Tenant-scoped reads and writes.
- Purchase to inventory effects.
- Production consumption and output.
- Payment and ledger consistency.
- Assistant retrieval scope.

### End-to-End Tests

- New tenant onboarding.
- Pharmacy workflow regression.
- Meat manufacturing workflow.
- RTL and LTR layout.
- Admin approval of knowledge.
- Plan limits.
- Backup and restore.

### Security Tests

- Cross-tenant IDOR attempts.
- Unauthorized server actions.
- Export scope.
- File upload validation.
- Session and role changes.
- External provider secret exposure.

## 23. Observability and Product Metrics

### Operational Metrics

- Request latency by route.
- Database query latency.
- Error rate by tenant.
- Background job failures.
- Backup success and restore duration.
- External AI request count and failure rate.

### Product Metrics

- Tenant setup completion rate.
- Time to first item.
- Time to first purchase.
- Time to first production order.
- Weekly active users per tenant.
- Feature activation by industry.
- Number of support requests per tenant.
- Internal assistant answer rate.
- Unanswered question rate.
- Knowledge article helpfulness.

### Initial Success Targets

- New tenant setup completed in under 15 minutes.
- First primary workflow completed in under 10 minutes.
- Zero confirmed cross-tenant data leaks.
- At least 60 percent of assistant questions answered internally before disabling external fallback.
- Critical workflow regression rate below 1 percent during pilot.

## 24. Main Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Adding tenant support too late | Very high | Introduce tenant context before more vertical features |
| Pharmacy logic leaks into core | High | Use generic item and workflow boundaries |
| Overbuilding manufacturing | High | Start with a narrow meat production MVP |
| Data migration mismatch | Very high | Additive migration, reconciliation, dual-read diagnostics |
| Complex onboarding | High | Industry templates and progressive disclosure |
| Weak tenant authorization | Very high | Server-side scope helpers and cross-tenant tests |
| AI hallucination | High | Approved knowledge, source priority, explicit limitations |
| Large custom-field sprawl | Medium | Controlled field types and validation |
| Slow reports at scale | Medium | Read models, indexes, pagination, async exports |
| Premature billing work | Medium | Define entitlements first, integrate billing after pilot |

## 25. Decisions That Must Be Preserved

- The current stack remains the default implementation stack.
- No destructive database reset is acceptable.
- A new industry is a module or pack, not a fork of the application.
- Tenant isolation is a server and database concern, not a UI concern.
- Internal knowledge must be approved before publication.
- Financial and inventory history must remain auditable.
- Basic mode must be the default for small businesses.
- Every new module needs permissions, empty states, loading states, error handling, tests, and documentation.

## 26. Immediate Next Actions

The next implementation sequence is:

1. Audit and tag all current pharmacy-specific schema fields and routes.
2. Add the default tenant and tenant-aware session context.
3. Introduce tenant scope helpers and cross-tenant tests.
4. Define the generic Item, Unit, Warehouse, Lot, and Document contracts.
5. Build compatibility adapters around the current pharmacy models.
6. Implement the smallest useful manufacturing slice: BOM, production order, consumption, output, yield, and lot traceability.
7. Create the food manufacturing onboarding template.
8. Pilot with one controlled meat or food manufacturing customer.
9. Use pilot feedback to finalize entitlements, billing, and advanced quality features.

## 27. Definition of Done for the Transformation

The transformation is complete when:

- A pharmacy and a meat manufacturer can use the same deployed application.
- Each tenant has isolated data, users, settings, files, reports, and knowledge.
- Industry-specific modules can be enabled without changing shared core code.
- A new tenant can onboard using a template instead of manual developer setup.
- Core purchase, inventory, sale, payment, and audit workflows are reusable.
- Meat production can trace inputs, output, waste, quality, and expiry.
- The assistant answers from tenant-approved internal knowledge first.
- Plans and feature entitlements are enforced server-side.
- Existing pharmacy data has been migrated and reconciled safely.
- Automated tests cover core workflows, tenant isolation, permissions, and RTL/LTR behavior.

## Appendix A - Terminology

| Term | Meaning |
| --- | --- |
| Tenant | A customer company and its isolated workspace |
| Industry Pack | A set of labels, fields, workflows, reports, and knowledge for one industry |
| Core Module | Functionality shared across multiple industries |
| Item | A generic material, product, service, or consumable |
| Lot | A traceable quantity produced or received together |
| BOM | Bill of materials or recipe used to produce an item |
| Production Order | An instruction to convert inputs into outputs |
| Entitlement | A capability or limit granted by a subscription plan |
| Knowledge Article | An approved assistant answer with scope and version |

## Appendix B - Reference Files

The implementation should stay aligned with these repository references:

- `prisma/schema.prisma` for the current data model.
- `DATABASE_SCHEMA.md` for the current database reference.
- `ARCHITECTURE_DECISIONS.md` for existing engineering principles.
- `DESIGN_SYSTEM.md` for UI consistency.
- `PROJECT_PLAN.md` for the current MVP history.
- `src/features/assistant` for the current assistant and knowledge implementation.
