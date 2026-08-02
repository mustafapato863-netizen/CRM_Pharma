# خطة احترافية لتحسين الـ Technology Stack

**المشروع:** CRM_Sys
**نوع الخطة:** تنفيذ تدريجي آمن لمشروع قائم
**تاريخ خط الأساس:** 2026-08-01
**الجمهور المستهدف:** مطور أو موديل محدود القدرة ينفذ مهمة واحدة في كل مرة

---

## 1. الهدف

تحسين أداء واستقرار وقابلية صيانة الـ stack الحالي بدون إعادة كتابة التطبيق، وبدون تغيير وظائف المستخدم أو شكل النظام أثناء مراحل التنظيف التقنية.

النتيجة المستهدفة:

- Stack واحد واضح وموثق بدل قرارات متعارضة.
- Authentication واحد بدل NextAuth وSupabase Auth معًا.
- إزالة المكتبات غير المستخدمة.
- تقليل JavaScript المحمل أول مرة في الشاشات الثقيلة.
- عزل MUI وDataGrid خلف مكونات مشتركة قابلة للاستبدال مستقبلًا.
- اختبارات وCI تمنع الانحدارات قبل تحويل النظام إلى SaaS متعدد المؤسسات.

---

## 2. القرارات الثابتة

هذه القرارات لا يجوز للمُنفذ تغييرها أثناء الخطة:

1. الاحتفاظ بـ Next.js وReact وTypeScript وPostgreSQL وPrisma.
2. الاحتفاظ بـ MUI كنظام الواجهة الحالي.
3. عدم استبدال MUI بـ Tailwind أو shadcn أو Ant Design ضمن هذه الخطة.
4. الاحتفاظ بـ MUI DataGrid حاليًا، ووضع قرار Pro/Premium أو TanStack في ADR مستقل.
5. الاحتفاظ بـ React Hook Form وZod وnext-intl وdate-fns.
6. استخدام NextAuth الحالي فقط في مرحلة التنظيف، وعدم ترقية Auth.js في نفس المرحلة.
7. عدم تعديل Prisma schema أو بيانات المستخدمين أو كلمات المرور ضمن هذه الخطة.
8. عدم تنفيذ multi-tenancy ضمن هذه الخطة؛ له Migration وخطة مستقلة.
9. عدم استخدام `npm audit fix --force` أو تحديث كل الحزم دفعة واحدة.
10. عدم لمس تعديلات الواجهة الموجودة حاليًا إلا إذا كانت المهمة تذكر الملف صراحة.

---

## 3. خط الأساس الموثق

### 3.1 نتائج البناء

| القياس | القيمة الحالية |
|---|---:|
| `npm run lint` | ناجح |
| `npm run build` | ناجح |
| Shared First Load JS | 102 kB |
| `/dashboard` | 184 kB |
| `/products` | 635 kB |
| `/batches` | 637 kB |
| `/parties` | 633 kB |
| `/ledger` | 641 kB |
| `/reports` | 470 kB |

### 3.2 الاعتماديات المؤكد أنها غير مستخدمة أو غير مفعلة

| الحزمة | الحالة الحالية | القرار |
|---|---|---|
| `zustand` | لا توجد imports | حذف |
| `framer-motion` | لا توجد imports | حذف |
| `@auth/prisma-adapter` | لا توجد imports | حذف |
| `@tanstack/react-query` | Provider فقط، لا توجد queries | حذف مؤقت |
| `@supabase/supabase-js` | لا توجد imports مباشرة | حذف بعد تنظيف Auth |
| `@supabase/ssr` | مستخدم فقط في Supabase helpers وmiddleware | حذف بعد تنظيف Auth |

### 3.3 المخاطر الحالية

| الخطر | الشدة | الدليل |
|---|---|---|
| نظاما جلسات في middleware | عالية | Supabase `getClaims()` ثم NextAuth `getToken()` |
| لا توجد اختبارات فعلية | عالية | `npm test` مجرد رسالة، ومجلدات الاختبار فارغة |
| قائمة middleware ناقصة | عالية | لا تشمل batches وpayments وreturns وbackup وغيرها |
| تنفيذان للصلاحيات | متوسطة | `src/lib/auth.ts` و`src/lib/permissions.ts` |
| ExcelJS داخل مسارات Client | متوسطة | static import في سبع أدوات تصدير |
| مكونات Client ضخمة | متوسطة | بعضها بين 800 و1885 سطرًا |
| اختلاف إصدارات Next وESLint config | متوسطة | Next 15 مقابل `eslint-config-next` 16 |
| وثائق stack غير مطابقة للكود | متوسطة | الوثائق تختار shadcn/Tailwind والكود يستخدم MUI |

---

## 4. بروتوكول التنفيذ للموديل الأقل

يجب إرسال هذا النص للموديل قبل كل Task:

```text
اقرأ docs/01_PROJECT/TECH_STACK_OPTIMIZATION_EXECUTION_PLAN.md بالكامل.
نفذ Task ID المحدد فقط ولا تبدأ أي Task آخر.
افحص git status قبل التعديل ولا تعدل أو تلغ تغييرات لم تنشئها.
اقرأ كل الملفات المذكورة في Allowed Files قبل التعديل.
لا تغير UI أو business behavior إلا إذا طلبت المهمة ذلك صراحة.
استخدم apply_patch في التعديلات اليدوية.
شغل أوامر التحقق بالترتيب، وإذا فشل أمر توقف وأصلح سبب الفشل داخل نطاق المهمة فقط.
اعرض git diff للملفات التي عدلتها وراجع عدم وجود secrets أو تغييرات جانبية.
في النهاية اذكر: الملفات المعدلة، نتائج التحقق، وأي خطر متبقٍ. ثم توقف.
```

قواعد إضافية:

- مهمة واحدة فقط في كل session أو commit.
- ممنوع تنفيذ Search and Replace واسع دون مراجعة كل نتيجة.
- ممنوع حذف ملف قبل إثبات عدم وجود imports له باستخدام `rg`.
- ممنوع تعديل `.env` الحقيقي أو طباعة محتواه.
- أي تغيير Auth يجب أن يسبقه اختبار characterization.
- أي تغيير bundle يجب أن يقارن build قبل وبعد.
- إذا زاد حجم أي route رئيسي أكثر من 5%، تعتبر المهمة غير مكتملة.

---

## 5. ترتيب التنفيذ الإجباري

```text
OPT-00
  -> QA-01
  -> QA-02
  -> AUTH-01
  -> AUTH-02
  -> DEP-01
  -> PERF-01
  -> PERF-02
  -> UI-01
  -> UI-02A ثم UI-02B ثم UI-02C
  -> VER-01
  -> CI-01
  -> DOC-01
  -> RELEASE-01
```

لا يجوز تقديم `DEP-01` قبل `AUTH-02` لأن Supabase ما زال مستخدمًا في middleware. ولا يجوز تقديم `AUTH-02` قبل اختبارات `QA-02`.

### متابعة التنفيذ

لا تُحوّل أي مهمة إلى `Complete` إلا بعد نجاح جميع أوامر التحقق الخاصة بها.

| Task | Status | Depends On |
|---|---|---|
| OPT-00 | Complete | - |
| QA-01 | Complete | OPT-00 |
| QA-02 | Complete | QA-01 |
| AUTH-01 | Complete | QA-02 |
| AUTH-02 | Complete | AUTH-01 |
| DEP-01 | Complete | AUTH-02 |
| PERF-01 | Complete | DEP-01 |
| PERF-02 | Complete | PERF-01 |
| UI-01 | Complete | PERF-02 |
| UI-02A | Partial / deferred | UI-01 |
| UI-02B | Deferred | UI-02A |
| UI-02C | Deferred | UI-02B |
| VER-01 | Complete | UI-01 |
| CI-01 | Complete | VER-01 |
| DOC-01 | Complete | CI-01 |
| RELEASE-01 | Complete with local E2E limitation | DOC-01 |
| QA-03 | Complete | RELEASE-01 |

---

## 6. المهام التفصيلية

### OPT-00: تثبيت خط الأساس

**الهدف:** تسجيل حالة المشروع قبل أي تعديل تنفيذي.

**Allowed Files:**

- `docs/01_PROJECT/TECH_STACK_OPTIMIZATION_BASELINE.md` جديد فقط.

**الخطوات:**

1. شغّل `git status --short` وسجل أسماء الملفات المتغيرة دون تعديلها.
2. شغّل `node -v` و`npm -v` و`npm ls --depth=0`.
3. شغّل `npm run lint`.
4. شغّل `npm run build` واحفظ جدول route sizes.
5. شغّل `npm test` وسجل أنه placeholder إذا ظل كذلك.
6. لا تصلح أي مشكلة في هذه المهمة؛ سجّلها فقط.

**معيار القبول:** ملف baseline يحتوي وقت التنفيذ والإصدارات ونتائج الأوامر وأحجام الصفحات.

**Rollback:** حذف ملف baseline فقط.

---

### QA-01: تأسيس أدوات الاختبار

**الهدف:** استبدال test placeholder بأدوات اختبار حقيقية قبل لمس Auth.

**Allowed Files:**

- `package.json`
- `package-lock.json`
- `vitest.config.ts` جديد
- `vitest.setup.ts` جديد
- `playwright.config.ts` جديد
- `tests/unit/smoke.test.ts` جديد
- `tests/integration/smoke.test.ts` جديد
- `tests/e2e/smoke.spec.ts` جديد
- `.gitignore` عند الحاجة لنتائج Playwright فقط

**Packages المقترحة:**

```powershell
npm install --save-dev vitest vite-tsconfig-paths jsdom `
  @testing-library/react @testing-library/jest-dom @testing-library/user-event `
  @playwright/test
npx playwright install chromium
```

**Scripts المطلوبة:**

```json
{
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:unit": "vitest run tests/unit",
  "test:integration": "vitest run tests/integration",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "check": "npm run lint && npm run typecheck && npm run test:unit && npm run build"
}
```

**الخطوات:**

1. أضف Vitest مع alias `@` إلى `src` باستخدام `vite-tsconfig-paths`.
2. استخدم `jsdom` لاختبارات React فقط.
3. استبعد `tests/e2e/**` من Vitest حتى لا يحاول تشغيل ملفات Playwright.
4. أضف smoke unit وintegration tests حقيقية لاختبار تشغيل الـscripts.
5. أضف Playwright config يستخدم Chromium فقط في البداية.
6. اجعل `webServer` يشغّل التطبيق محليًا على port اختبار منفصل.
7. لا تستخدم قاعدة Production أو قاعدة التطوير في E2E.

**أوامر التحقق:**

```powershell
npm run typecheck
npm run test:unit
npm run test:integration
npm run lint
npm run build
```

**معيار القبول:** `npm test` ينفذ اختبارًا حقيقيًا ولا يطبع placeholder.

**ممنوع:** إضافة Jest مع Vitest، أو تشغيل E2E على قاعدة Production.

---

### QA-02: اختبارات Characterization للـAuth والصلاحيات

**الهدف:** تثبيت السلوك الحالي قبل توحيد الصلاحيات وحذف Supabase Auth.

**Allowed Files:**

- `tests/unit/permissions.test.ts` جديد
- `tests/e2e/auth.spec.ts` جديد
- `tests/fixtures/auth-user.ts` جديد عند الحاجة
- `.env.test.example` جديد بدون secrets

**الحالات المطلوبة:**

- `hasPermission(null, key)` يعيد false.
- الصلاحية المباشرة المفعلة تعيد true.
- aliases مثل `productsView` و`stockInCreate` تعمل كما هو متوقع.
- المستخدم غير المسجل يتحول من كل route محمي إلى `/login`.
- `/login` يظل عامًا.
- بيانات دخول صحيحة تفتح `/dashboard`.
- بيانات دخول خاطئة لا تنشئ session.
- المستخدم غير النشط لا يستطيع الدخول.

**المسارات المحمية المطلوب تغطيتها:**

```text
/dashboard /products /batches /parties /stock /inventory/movements
/purchases /sales /payments /returns /ledger /expiry-alerts
/reports /users /settings /backup
```

**سلامة قاعدة الاختبار:**

- استخدم `DATABASE_URL_TEST` أو قاعدة CI منفصلة.
- أنشئ مستخدمًا باسم فريد يبدأ بـ `e2e_`.
- احذف fixture بعد الاختبارات.
- أوقف الاختبار فورًا إذا كان عنوان القاعدة مساويًا لـ Production.

**معيار القبول:** الاختبارات تنجح على الكود الحالي قبل أي refactor.

---

### AUTH-01: توحيد عقد الصلاحيات

**الهدف:** جعل مصدر واحد فقط مسؤولًا عن Permission types والتحقق منها.

**Allowed Files:**

- `src/lib/auth.ts`
- `src/lib/permissions.ts`
- `src/types/next-auth.d.ts`
- ملفات imports التي يشير إليها `rg '@/lib/auth|@/lib/permissions'`
- `tests/unit/permissions.test.ts`

**التصميم المطلوب:**

- `src/lib/auth.ts`: مسؤول فقط عن `auth()` والوصول إلى session.
- `src/lib/permissions.ts`: يحتوي `PermissionKey`, `PermissionMap`, aliases, `hasPermission`, `requirePermission`.
- استخدم توقيعًا واحدًا فقط: `requirePermission(session, permission)`.
- لا تستخدم `any` في JWT callbacks؛ تعتمد الأنواع على `next-auth.d.ts`.
- لا تغير أسماء permission keys أو قيم المستخدمين الحالية.

**خطوات التنفيذ:**

1. انقل الأنواع من `auth.ts` إلى `permissions.ts`.
2. حدّث imports في المكونات والأكشنز.
3. أزل `hasPermission` و`requirePermission` المكررتين من `auth.ts`.
4. شغّل `rg` للتأكد من عدم استيراد Permission types من `auth.ts`.
5. شغّل اختبارات aliases والصلاحيات.

**أوامر التحقق:**

```powershell
rg -n "PermissionKey|PermissionMap|hasPermission|requirePermission" src
npm run test:unit
npm run typecheck
npm run lint
npm run build
```

**معيار القبول:** مصدر واحد للصلاحيات، دون تغيير سلوك صفحات المستخدمين أو الأكشنز.

---

### AUTH-02: إزالة ازدواج NextAuth وSupabase Auth

**الهدف:** middleware واحد يعتمد على NextAuth JWT فقط.

**Allowed Files:**

- `middleware.ts`
- `src/utils/supabase/client.ts`
- `src/utils/supabase/server.ts`
- `src/utils/supabase/middleware.ts`
- `.env.example`
- اختبارات Auth من `QA-02`
- ملف route constants جديد إذا لزم

**خطوات التنفيذ:**

1. تأكد بـ`rg` أن Supabase helpers لا يستخدمها أي feature.
2. أزل `updateSession()` من middleware.
3. استخدم `NextResponse.next()` للطلب المسموح.
4. استخدم secret fallback متطابقًا مع `auth.ts`: `AUTH_SECRET ?? NEXTAUTH_SECRET`.
5. أضف المسارات الناقصة إلى matcher وقائمة الحماية.
6. احذف `src/utils/supabase` بعد التأكد من عدم وجود imports.
7. احذف متغيرات Supabase العامة من `.env.example` فقط.
8. لا تحذف `DATABASE_URL` حتى لو كانت القاعدة مستضافة على Supabase.

**أوامر التحقق:**

```powershell
rg -n "supabase|NEXT_PUBLIC_SUPABASE" src middleware.ts .env.example
npm run test:unit
npm run test:e2e
npm run lint
npm run build
```

**معيار القبول:** لا توجد مكالمة Supabase Auth، وكل المسارات المحمية تحول غير المسجل إلى login.

**Rollback:** استعادة middleware وSupabase helpers فقط؛ لا تغير قاعدة البيانات.

**ممنوع:** ترقية NextAuth أو تغيير strategy من JWT في هذه المهمة.

---

### DEP-01: إزالة الاعتماديات غير المستخدمة

**الهدف:** تصغير dependency surface بعد اكتمال Auth cleanup.

**Allowed Files:**

- `package.json`
- `package-lock.json`
- `src/shared/providers/Providers.tsx`
- `src/shared/providers/QueryProvider.tsx`

**خطوات التنفيذ:**

1. أزل `QueryProvider` من provider tree.
2. احذف ملف `QueryProvider.tsx`.
3. شغّل `rg` لكل package قبل الحذف.
4. نفذ:

```powershell
npm uninstall zustand framer-motion @auth/prisma-adapter `
  @tanstack/react-query @supabase/ssr @supabase/supabase-js
```

5. لا تحذف `@emotion/react` أو `@emotion/styled` لأن MUI يعتمد عليهما.
6. شغّل `npm ls --depth=0` وتأكد من عدم وجود `invalid` packages.

**معيار القبول:** لا imports مكسورة، وProviders يحتوي MUI وToast فقط، والبناء ناجح.

**Rollback:** `git restore package.json package-lock.json` واستعادة QueryProvider عند الحاجة فقط.

---

### PERF-01: عزل ExcelJS عن Initial Bundle

**الهدف:** تحميل ExcelJS عند طلب XLSX فقط.

**Allowed Files:**

- `src/features/batches/utils/export.ts`
- `src/features/inventory/utils/export.ts`
- `src/features/parties/utils/export.ts`
- `src/features/products/utils/export.ts`
- `src/shared/lib/export/inventoryMovementsExport.ts`
- `src/shared/lib/export/ledgerExport.ts`
- `src/shared/lib/export/reportsExport.ts`
- مكونات أزرار التصدير لإضافة loading/error فقط

**النمط المطلوب داخل كل XLSX function:**

```ts
export async function exportSomethingToXlsx(rows: Row[]) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  // Existing workbook logic remains unchanged.
}
```

**خطوات التنفيذ:**

1. احذف كل static import لـExcelJS.
2. أضف dynamic import داخل الدالة، وليس عند مستوى الملف.
3. حافظ على CSV functions بدون أي import لـExcelJS.
4. أضف حالة `isExporting` لمنع الضغط المتكرر إذا لم تكن موجودة.
5. اعرض رسالة خطأ للمستخدم إذا فشل التصدير.
6. لا تغير أسماء الأعمدة أو تنسيق الملفات في هذه المهمة.

**التحقق الوظيفي:**

- تصدير Products وBatches وParties وLedger وReports إلى XLSX.
- فتح الملفات الناتجة والتأكد من worksheet والأعمدة والصفوف.
- تصدير CSV والتأكد أنه لا ينتظر ExcelJS.

**معيار الأداء:** انخفاض صفحات DataGrid المستهدفة أو ظهور ExcelJS في lazy chunk منفصل. إذا لم يحدث، افحص call sites بدل إعلان النجاح.

---

### PERF-02: إضافة Bundle Analyzer وميزانية أداء

**الهدف:** تحويل الأداء من انطباع إلى قياس متكرر.

**Allowed Files:**

- `package.json`
- `package-lock.json`
- `next.config.ts`
- `scripts/check-bundle-budget.mjs` جديد
- `docs/01_PROJECT/TECH_STACK_OPTIMIZATION_BASELINE.md`

**الخطوات:**

1. أضف `@next/bundle-analyzer` كـdev dependency.
2. فعله فقط عند `ANALYZE=true`.
3. أضف script باسم `analyze`.
4. خزّن baseline route sizes بصيغة يمكن مقارنتها.
5. أضف budget مبدئيًا:

```text
Shared First Load JS: لا يزيد عن 110 kB
أي route غير DataGrid: لا يزيد أكثر من 5% عن baseline
DataGrid routes: مطلوب انخفاض 15% على الأقل بعد PERF-01، أو توثيق السبب
```

6. لا تفعل experimental flags فقط من أجل رقم أصغر.

**تشغيل PowerShell:**

```powershell
$env:ANALYZE='true'
npm run build
Remove-Item Env:ANALYZE
```

**معيار القبول:** تقرير analyzer قابل للفتح، وbudget check يفشل فعلًا عند تجاوز الحد.

---

### UI-01: تثبيت حدود MUI وDataGrid

**الهدف:** منع ارتباط كل features مباشرة بتفاصيل MUI X.

**Allowed Files:**

- `src/shared/ui/app-data-grid.tsx`
- `src/shared/theme/mui-theme.ts`
- DataGrid call sites عند الحاجة فقط
- `docs/01_PROJECT/ADR-MUI-DATAGRID.md` جديد

**الخطوات:**

1. اجعل `AppDataGrid` generic بدل `rows: readonly any[]`.
2. وحّد locale وrow density وloading وempty state وpagination داخله.
3. لا تجبر editable grids على wrapper لا يدعم editing.
4. أنشئ `AppEditableDataGrid` مستقلًا فقط إذا وُجدت حالتا استخدام فعليتان على الأقل.
5. لا تحول كل DataGrid usages في commit واحد.
6. اكتب ADR يقارن:

| الخيار | التكلفة | المرونة | وقت التطوير | الاستخدام المقترح |
|---|---|---|---|---|
| MUI DataGrid Community | مجاني | متوسطة | الأقل | CRUD الحالي |
| MUI X Pro/Premium | ترخيص | عالية | منخفض | التصنيع والجداول المتقدمة |
| TanStack Table + Virtual | وقت تطوير | الأعلى | مرتفع | عند رفض الترخيص والحاجة لتخصيص عميق |

**القرار الحالي في ADR:** الاحتفاظ بـCommunity حتى تتحدد احتياجات BOM والتجميع والتثبيت.

**معيار القبول:** كل display grids الجديدة تمر عبر wrapper، ولا يوجد visual regression.

---

### UI-02A: تفكيك Stock Movement Quick Entry

**الهدف:** تقليل صعوبة تعديل ملف حجمه يقارب 1885 سطرًا دون تغيير UX.

**Allowed Files:**

- `src/features/inventory/components/stock-movement-quick-entry.tsx`
- ملفات جديدة داخل نفس feature فقط

**الاستخراج المقترح:**

```text
stock-movement/types.ts
stock-movement/constants.ts
stock-movement/use-stock-movement-form.ts
stock-movement/stock-movement-toolbar.tsx
stock-movement/stock-movement-grid.tsx
stock-movement/stock-movement-summary.tsx
```

**قواعد التنفيذ:**

- استخراج ميكانيكي أولًا دون إعادة تصميم.
- لا تغير action contracts أو validation أو calculations.
- لا تضف Zustand أو Context جديدًا.
- لا تضف `useMemo` و`useCallback` إلا عند وجود سبب مقاس.
- نفذ visual smoke test على desktop وmobile وRTL.

**معيار القبول:** الملف المنسق الرئيسي أقل من 500 سطر، وكل التدفقات القديمة تعمل.

---

### UI-02B: تفكيك Invoice Workspace

**الهدف:** تفكيك ملف يقارب 1491 سطرًا مع حماية حسابات الفاتورة.

**شرط مسبق:** اختبارات unit للإجمالي والخصم والضريبة إن وجدت.

**الاستخراج المقترح:** header، customer selector، line editor، totals، submit section، وhook للتنسيق فقط.

**ممنوع:** نقل قواعد مالية إلى component hook إذا كانت يجب أن تكون domain function، أو تغيير Decimal إلى JavaScript float دون اختبار.

**معيار القبول:** نفس القيم النهائية ونفس transaction payload قبل وبعد.

---

### UI-02C: تفكيك Users وReports

**الهدف:** فصل dialogs والfilters والجداول وأكشنز التصدير عن المكونات الرئيسية.

**Allowed Scope لكل تشغيل:** ملف رئيسي واحد فقط؛ لا تنفذ Users وReports في نفس المهمة.

**معيار القبول:** لا تغيير في permission gating، ولا تحميل تقرير أو dialog غير مفتوح إذا أمكن lazy-load بأمان.

---

### VER-01: محاذاة الإصدارات وسياسة التحديث

**الهدف:** منع التوافق العرضي بين major versions.

**Allowed Files:**

- `package.json`
- `package-lock.json`
- `.nvmrc` جديد
- `docs/01_PROJECT/DEPENDENCY_POLICY.md` جديد

**الخطوات:**

1. وحّد `eslint-config-next` مع Next 15 الحالي بدل major 16.
2. لا ترق Next إلى 16 في هذه المهمة.
3. ثبّت Node runtime المستخدم في المشروع؛ baseline الحالي Node 24.
4. استخدم `npm ci` في CI والإنتاج بدل `npm install` حيث يلزم reproducibility.
5. أضف سياسة تحديث:

```text
Patch updates: شهريًا بعد CI
Minor updates: في branch مستقل
Major updates: ADR + branch + full regression
Security updates: حسب الشدة، بدون --force
```

6. شغّل `npm outdated` و`npm audit --omit=dev` كتقارير فقط.

**معيار القبول:** لا invalid peer dependencies، وlint/build/tests ناجحة.

---

### CI-01: بوابة الجودة المستمرة

**الهدف:** منع merge لكود لا يبني أو يكسر الاختبارات.

**Allowed Files:**

- `.github/workflows/quality.yml` جديد
- `package.json` عند الحاجة إلى scripts فقط
- ملفات إعداد الاختبارات

**Pipeline المطلوبة:**

1. Checkout.
2. Setup Node بنفس الإصدار المثبت في المشروع مع npm cache.
3. PostgreSQL service لقاعدة اختبار منفصلة.
4. `npm ci`.
5. `npx prisma generate`.
6. `npx prisma migrate deploy` على قاعدة الاختبار.
7. `npm run lint`.
8. `npm run typecheck`.
9. `npm run test:unit`.
10. `npm run test:integration` عند توفرها.
11. `npm run build`.
12. E2E في job منفصل بعد نجاح الخطوات السابقة.

**أمان CI:**

- لا secrets حقيقية في workflow.
- استخدم secret عشوائي للاختبارات فقط.
- لا تتصل بقاعدة local أو production.
- لا تشغل Prisma seed إنتاجي.

**معيار القبول:** فشل test تجريبي يؤدي إلى CI أحمر، ثم يعود أخضر بعد إرجاع الاختبار.

---

### DOC-01: توحيد وثائق الـStack

**الهدف:** منع الموديلات والمطورين من اتباع قرارات قديمة.

**Allowed Files:**

- `DEPENDENCIES.md`
- `PACKAGE_DECISIONS.md`
- `docs/01_PROJECT/ARCHITECTURE.md`
- `docs/01_PROJECT/DEPENDENCY_POLICY.md`
- `.env.example`
- `PRODUCTION.md`

**التعديلات المطلوبة:**

- MUI هو UI foundation الحالي.
- Tailwind/shadcn غير معتمدين في التطبيق التشغيلي الحالي.
- NextAuth هو نظام الجلسات الحالي.
- Supabase يمكن استخدامه كاستضافة PostgreSQL فقط عبر `DATABASE_URL`، وليس Auth SDK.
- React Query يعاد فقط عند وجود use case يحتاج client cache أو polling.
- Zustand يعاد فقط عند وجود global client state حقيقي لا يناسب URL أو server state.
- أصلح encoding التالف في وثائق الإنتاج بدل نسخ النص التالف.

**معيار القبول:** `package.json` والوثائق يصفان نفس stack بلا تناقضات.

---

### RELEASE-01: بوابة الإغلاق

**الهدف:** إثبات أن خطة التحسين لم تكسر وظائف النظام.

**الأوامر الإلزامية:**

```powershell
npm ci
npx prisma generate
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run build
npm run test:e2e
npm ls --depth=0
```

**اختبار يدوي:**

- تسجيل الدخول والخروج.
- التحويل إلى login من كل route محمي.
- صلاحيات admin وصلاحيات مستخدم محدود.
- العربية والإنجليزية واتجاه RTL/LTR.
- الوضع الفاتح والداكن.
- Products وBatches وParties وStock وLedger وReports.
- تصدير CSV وXLSX وفتح الملفات الناتجة.
- Desktop بعرض 1440 وMobile بعرض 390.
- عدم وجود أخطاء console أو hydration warnings.

**معيار القبول النهائي:**

- كل الأوامر ناجحة.
- لا dependency غير مستخدمة من القائمة المستهدفة.
- لا Supabase Auth في runtime.
- لا static ExcelJS import.
- لا route رئيسي زاد أكثر من 5% بلا مبرر موثق.
- الاختبارات لم تعد placeholder.
- لا تغييرات غير مقصودة في UI أو business behavior.

---

## 7. Backlog بعد إغلاق الخطة

هذه الأعمال لا تنفذ أثناء خطة التحسين الحالية:

### 7.1 ترقية Auth.js

تتم في branch مستقل بعد multi-tenancy design. تشمل Organization membership وactive organization وsession claims واختبارات cross-tenant.

### 7.2 إعادة React Query

يُعاد فقط عند وجود أحد الآتي:

- Polling لشاشات الإنتاج الحية.
- Optimistic mutations لها قيمة UX حقيقية.
- Cache مشترك بين أكثر من شاشة Client.
- Offline أو background refresh.

### 7.3 Server-side exports

عند تجاوز 5,000 صف أو حدوث ضغط ذاكرة في المتصفح، يتحول XLSX إلى job على server/worker مع رابط تحميل مؤقت.

### 7.4 اختيار Grid للتصنيع

بعد توثيق احتياجات BOM وWork Orders وWIP والجودة، يقرر ADR جديد بين MUI X المدفوع وTanStack Table. لا يتم بناء grid engine مخصص قبل وجود المتطلبات.

### 7.5 Multi-tenancy

يبدأ فقط بعد نجاح هذه الخطة وإغلاق Auth cleanup والاختبارات، باستخدام Migration مستقلة وخطة rollback وحماية cross-tenant.

---

## 8. نموذج تقرير كل مهمة

```text
Task ID:
Status: Completed / Blocked

Files changed:
- ...

Validation:
- npm run test:unit: PASS/FAIL
- npm run typecheck: PASS/FAIL
- npm run lint: PASS/FAIL
- npm run build: PASS/FAIL

Bundle impact:
- Before:
- After:

Behavior verified:
- ...

Residual risks:
- ...

Next allowed task:
- ...
```

لا يبدأ المنفذ المهمة التالية تلقائيًا بعد التقرير.
