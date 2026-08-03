# خطة تنفيذ دورة تعلم المساعد

## الهدف
إضافة دورة معرفة داخلية آمنة للمساعد: تسجيل الأسئلة، تحليلها للأدمن، اعتماد الإجابات، ثم إعطاء الأولوية لقاعدة المعرفة الداخلية قبل أي مزود خارجي.

## المراحل
- [completed] 1. تدقيق البنية الحالية وتحديد نقاط الدمج.
- [completed] 2. إضافة نماذج قاعدة البيانات والهجرة بدون حذف بيانات.
- [completed] 3. إضافة تسجيل الأسئلة والتقييمات مع تنقية البيانات.
- [completed] 4. بناء صفحة Admin AI Insights وإجراءات الاعتماد.
- [completed] 5. ربط المساعد بالمعرفة الداخلية والبحث المحلي.
- [completed] 6. إضافة اختبارات الصلاحيات، قاعدة المعرفة، والـ UI الأساسي.
- [completed] 7. تشغيل typecheck وlint وunit وbuild ومراجعة نهائية.

## قرارات مهمة
- التعلم التلقائي يعني تجميع الأسئلة واقتراحها، وليس نشر إجابة غير مراجعة.
- جميع عمليات الإدارة تتطلب صلاحيات الأدمن الحالية: users + settings.
- سيتم حفظ نسخة منقاة من السؤال فقط، مع إخفاء البيانات الحساسة.
- أولوية الإجابة: internal knowledge ثم FAQ الثابتة ثم المزود الخارجي كحل أخير.

## الأخطاء
| Build attempt | First run exceeded 180s | Re-ran with a 360s timeout; build completed successfully. |
| E2E parallel run | Chromium binary missing; Edge run had 4 login timeouts under 6 workers | Re-ran with installed Microsoft Edge and one worker; smoke 5/5 and RTL 1/1 passed. |

## SaaS Implementation Progress
- [completed] Phase 1 foundation: Tenant, Branch, TenantMembership, tenant-aware sessions, strict tenant ownership columns, default-tenant backfill, scoped operational reads/writes, and compatibility fallback for existing sessions.
- [completed] Phase 1 isolation exit slice: two-tenant integration coverage rejects cross-tenant warehouse/item payloads and verifies stock overdraw protection.
- [completed] Phase 2 foundation: generic ItemKind and TrackingMode enums, ItemCategory, UnitOfMeasure, Item adapter records for legacy products, automatic tenant-scoped item code generation, core item query/action service, and `/catalog` workspace.
- [completed] Phase 3 foundation: Warehouse, InventoryDocument, InventoryDocumentLine, InventoryMovement, receipt/delivery/transfer/adjustment/return actions, balance checks, payment records, and `/operations` workspace.
- [completed] Phase 4 manufacturing foundation: BOMs, production orders, material consumption, output and waste movements, yield calculation, quality review, release/rejection, and `/manufacturing` workspace.
- [completed] Phase 5 onboarding foundation: industry templates, module/category/unit activation, basic/advanced operating modes, setup progress, first warehouse provisioning, and admin-only `/setup` workspace.
- [completed] Phase 3 hardening first slice: physical count drafts and approval-posted variances, source-document validation for generic returns, payment reconciliation visibility and safe invoice resync, and `/inventory/counts` plus `/payments/reconciliation` workspaces.
- [completed] Phase 3 order slice: generic purchase and sales orders, party/item validation, fulfillment into traceable receipt/delivery documents, stock protection, Lot/Expiry fulfillment entry, and `/orders` workspace.
- [completed] Verification: migrations clean, Prisma validation clean, typecheck clean, lint clean, unit tests 20/20, integration tests 13/13, production build clean with `/operations`, `/orders`, `/manufacturing`, `/setup`, `/inventory/counts`, and `/payments/reconciliation`, and Edge browser smoke 5/5 plus RTL 1/1 passed.
- [pending] Phase 1 final exit review: tenant administration, self-service onboarding, and broader export/background-job isolation coverage.
- [completed] Phase 3 hardening slice: multi-line order creation, partial fulfillment quantity editor, lot-aware count entry, expiry validation, and lot-preserving count adjustments.
- [pending] Phase 3 hardening remainder: richer payment reconciliation history/export and future lot-management refinements.
- [completed] Phase 7 commercial foundation: SaaS plan catalog, trial subscriptions, usage limits, platform-admin controls, module synchronization, audit events, and subscription/tenant workspaces.
- [completed] Phase 8 automation foundation: tenant-scoped backup export with checksum, safe backup validation, module-gated navigation, and a strict release-readiness gate.
- [pending] Phase 7/8 operational completion: self-service tenant signup, external billing adapter integration, isolated restore drill, load test, formal security review, incident runbook, and pilot sign-off.
- [pending] Phase 4 hardening: unit conversion enforcement, production lot traceability reports, detailed quality readings/notes, stage tracking, and pilot-specific costing.
- [pending] Phase 5 hardening: self-service onboarding, plan limits, module-gated navigation, import templates, guided first task, and industry-specific help content.
- [pending] Phase 5 hardening: self-service onboarding, plan limits, module-gated navigation, import templates, guided first task, and industry-specific help content.

## Application-wide UI Consistency Pass - 2026-08-03

### Goal
Extend the dashboard visual language to every authenticated workspace without changing routes, permissions, data contracts, or business behavior.

### Phases
- [completed] 1. Audit page shells, headers, filters, data grids, forms, drawers, and responsive RTL/LTR behavior.
- [completed] 2. Standardize shared shell surfaces and page-header composition.
- [completed] 3. Migrate high-traffic catalog and operations pages to the shared visual language.
- [completed] 4. Apply the shared tokens/theme to invoices, parties, payments, reports, admin, setup, and assistant workflows.
- [completed] 5. Capture representative light Arabic/English screenshots and run regression checks at desktop/tablet/mobile-capable responsive shell widths.

### Guardrails
- Preserve existing handlers, server actions, permissions, validation, pagination, exports, and API/database behavior.
- Prefer shared components and tokens over page-specific CSS.
- Keep Arabic RTL and English LTR geometrically mirrored, not manually duplicated.
- Keep tables readable and dense; never hide overflow or clip long operational content.

### Errors Encountered
| Error | Attempt | Resolution |
|---|---:|---|
| Existing planning files contain mojibake Arabic text | 1 | Preserve existing content and add this section in English for reliable execution. |

## Subscription Pricing Experience - 2026-08-03

### Goal
Create a credible SaaS subscription page with dummy pricing data and a platform-admin control surface for plans, durations, and discounts.

### Phases
- [completed] 1. Define a shared pricing catalog for Basic, Familiar, and Premium with monthly, quarterly, and yearly calculations.
- [completed] 2. Rebuild the tenant subscription page with responsive pricing cards, recommended-plan emphasis, trial/status context, and usage visibility.
- [completed] 3. Add platform-admin Pricing Studio with editable base prices, duration discounts, apply/reset actions, and browser-local demo persistence.
- [completed] 4. Preserve existing server-side tenant plan/status controls and document the billing-provider boundary.
- [completed] 5. Verify English/Arabic visual output, RTL breadcrumbs/labels/numbers, typecheck, lint, unit tests, build, and Edge smoke flow.

### Guardrails
- Do not treat browser-local pricing as production billing configuration.
- Keep platform-admin authorization on tenant plan/status mutations.
- Keep plan display names consistent between the pricing catalog and current-plan surfaces.
- Keep Arabic/LTR and English/RTL geometry mirrored without duplicating business logic.
