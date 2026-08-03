# نتائج التدقيق

## الحالة الحالية
- المشروع Next.js App Router مع Prisma/PostgreSQL وMUI.
- يوجد مساعد في `src/features/assistant` بإجابات FAQ ثابتة ومزود خارجي اختياري.
- توجد صلاحية أدمن مخصصة عبر `isAdminPermissions` وتعتمد على `users` و`settings`.
- التغييرات السابقة في المساعد غير ملتزمة بعد، لذلك يجب عدم عكسها أو تعديلها بلا قراءة.
- توجد migrations قائمة في `prisma/migrations`، ويجب إضافة migration جديدة غير مدمرة.

## المطلوب دمجه
- سؤال المستخدم يحتاج aggregate للتكرار واللغة والمسار والمصدر والحالة.
- الإجابات المعتمدة تحتاج سجلًا داخليًا ثنائي اللغة مع كلمات مفتاحية.
- صفحة الأدمن تحتاج metrics وقائمة مراجعة وتفاصيل واعتماد.
## Application-wide UI Audit - 2026-08-03
- Dashboard is the current visual reference: gradient mesh canvas, compact top bar, semantic hero, KPI hierarchy, two-column operational panels, and dense rounded data surface.
- Shared primitives already exist under `src/shared/theme/tokens`, `src/shared/ui`, `src/components/page-shell.tsx`, `src/components/page-header.tsx`, and `src/shared/ui/app-data-grid.tsx`.
- The visible mismatch is composition drift: many pages still use local `Card` radii, raw background colors, inconsistent page-header spacing, and ad-hoc DataGrid/Table wrappers.
- The products screenshot specifically shows the table surface becoming a large clipped capsule. The fix must be shared and must preserve horizontal table scrolling rather than applying page-level overflow clipping.
- Existing `ApplicationShell`/`Sidebar`/`Navbar` already provide the global canvas, sidebar, theme, and RTL direction. Page migrations should not duplicate those concerns.
- High-value migration order: products/catalog, batches/stock/movements, purchases/sales/payments, parties, reports/ledger, then admin/setup/assistant.
- The current dashboard uses populated data; first-run onboarding should remain conditional for empty workspaces and should not affect reference screenshots.
- Root cause of the oversized capsule treatment: component radius tokens were numeric values passed through MUI `sx`, so values such as `18` were multiplied by the theme radius. Component tokens now emit CSS-safe pixel strings, preserving the intended 12/18/24px geometry across all shared consumers.
- `AppDataGrid` now acts as a transparent table layer inside its parent surface instead of adding a second clipped surface. Its virtual scroller keeps horizontal scrolling available for dense operational columns.
- Representative Edge captures for products, batches, parties, catalog, purchases, and sales passed in both English and Arabic after a load-state wait. The final review showed consistent headers, compact controls, readable tables, and mirrored RTL alignment.
