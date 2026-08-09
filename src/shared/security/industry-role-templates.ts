import {
  permissionKeys,
  type PermissionKey,
  type PermissionMap,
} from "@/lib/permissions";

export const industryProfileKeys = [
  "PHARMACY",
  "FOOD_MANUFACTURING",
  "GENERAL_MANUFACTURING",
  "WHOLESALE",
  "RETAIL",
  "RESTAURANT",
  "GENERAL",
] as const;

export type IndustryProfileKey = (typeof industryProfileKeys)[number];
export type TenantRoleKey = "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
export type AccessScopeKey = "TENANT" | "BRANCH";
export type SupportedLocale = "en" | "ar";

export type LocalizedText = Record<SupportedLocale, string>;

export type IndustryRoleTemplate = {
  key: string;
  role: TenantRoleKey;
  defaultScope: AccessScopeKey;
  label: LocalizedText;
  description: LocalizedText;
  permissions: PermissionMap;
  recommended?: boolean;
};

export const permissionGroups: Array<{
  key: string;
  label: LocalizedText;
  permissions: PermissionKey[];
}> = [
  {
    key: "catalog",
    label: { en: "Catalog & batches", ar: "الكتالوج والتشغيلات" },
    permissions: [
      "products", "productsCreate", "productsEdit", "productsDelete",
      "batchView", "batchCreate", "batchEdit", "batchDelete",
    ],
  },
  {
    key: "parties",
    label: { en: "Customers & suppliers", ar: "العملاء والموردون" },
    permissions: [
      "parties", "partiesCreate", "partiesEdit", "partiesDelete",
      "partiesFinancials", "partiesStatement", "partiesExport", "partiesPrint",
    ],
  },
  {
    key: "inventory",
    label: { en: "Inventory operations", ar: "عمليات المخزون" },
    permissions: [
      "stock", "stockInView", "stockInCreate", "stockOutView", "stockOutCreate",
      "stockTransferCreate", "stockAdjustCreate", "stockAdjustApprove", "returnsCreate",
    ],
  },
  {
    key: "manufacturing",
    label: { en: "Manufacturing", ar: "التصنيع" },
    permissions: ["manufacturing", "manufacturingCreate", "manufacturingApprove"],
  },
  {
    key: "finance",
    label: { en: "Finance & insight", ar: "المالية والتحليلات" },
    permissions: ["ledger", "paymentsCreate", "reports", "expiryAlerts"],
  },
  {
    key: "administration",
    label: { en: "Administration", ar: "الإدارة" },
    permissions: ["dashboard", "setup", "users", "settings", "backupExport"],
  },
];

function permissionSet(...granted: PermissionKey[]): PermissionMap {
  const allowed = new Set(granted);
  return permissionKeys.reduce<PermissionMap>((result, key) => {
    result[key] = allowed.has(key);
    return result;
  }, {});
}

const viewPermissions: PermissionKey[] = [
  "dashboard", "products", "batchView", "parties", "stock",
  "stockInView", "stockOutView", "reports", "expiryAlerts",
];

const inventoryOperatorPermissions: PermissionKey[] = [
  "dashboard", "products", "batchView", "batchCreate", "batchEdit",
  "parties", "partiesCreate", "partiesEdit", "stock", "stockInView",
  "stockInCreate", "stockOutView", "stockOutCreate", "stockTransferCreate",
  "returnsCreate", "reports", "expiryAlerts",
];

const financePermissions: PermissionKey[] = [
  "dashboard", "parties", "partiesFinancials", "partiesStatement",
  "partiesExport", "partiesPrint", "ledger", "paymentsCreate", "reports",
];

const managerPermissions: PermissionKey[] = permissionKeys.filter(
  (key) => !["users", "settings", "backupExport"].includes(key),
);

function template(
  key: string,
  role: TenantRoleKey,
  defaultScope: AccessScopeKey,
  label: LocalizedText,
  description: LocalizedText,
  permissions: PermissionKey[],
  recommended = false,
): IndustryRoleTemplate {
  return {
    key,
    role,
    defaultScope,
    label,
    description,
    permissions: permissionSet(...permissions),
    recommended,
  };
}

const tenantAdmin = template(
  "common.tenant-admin",
  "ADMIN",
  "TENANT",
  { en: "Tenant administrator", ar: "مدير مساحة العمل" },
  {
    en: "Full operational and access-management control for this tenant.",
    ar: "تحكم كامل في التشغيل وإدارة الوصول داخل مساحة العمل.",
  },
  [...permissionKeys],
);

const industryTemplates: Record<IndustryProfileKey, IndustryRoleTemplate[]> = {
  PHARMACY: [
    template("pharmacy.manager", "MANAGER", "TENANT", { en: "Pharmacy manager", ar: "مدير الصيدلية" }, { en: "Runs catalog, stock, sales, finance, and reports.", ar: "يدير الكتالوج والمخزون والمبيعات والمالية والتقارير." }, managerPermissions, true),
    template("pharmacy.pharmacist", "OPERATOR", "BRANCH", { en: "Pharmacist", ar: "صيدلي" }, { en: "Manages medicines, batches, expiry, dispensing, and returns.", ar: "يدير الأدوية والتشغيلات والصلاحية والصرف والمرتجعات." }, [...inventoryOperatorPermissions, "productsCreate", "productsEdit"]),
    template("pharmacy.cashier", "OPERATOR", "BRANCH", { en: "Cashier", ar: "كاشير" }, { en: "Handles customer sales and payment collection.", ar: "ينفذ مبيعات العملاء وتحصيل المدفوعات." }, ["dashboard", "products", "stock", "stockOutView", "stockOutCreate", "parties", "partiesCreate", "ledger", "paymentsCreate"]),
    template("pharmacy.inventory-controller", "OPERATOR", "BRANCH", { en: "Inventory controller", ar: "مراقب مخزون" }, { en: "Controls receiving, transfers, counts, batches, and expiry.", ar: "يتابع الاستلام والتحويل والجرد والتشغيلات والصلاحية." }, [...inventoryOperatorPermissions, "stockAdjustCreate", "stockAdjustApprove"]),
  ],
  FOOD_MANUFACTURING: [
    template("food.plant-manager", "MANAGER", "TENANT", { en: "Plant manager", ar: "مدير المصنع" }, { en: "Owns production, stock, quality, and operating reports.", ar: "يدير الإنتاج والمخزون والجودة وتقارير التشغيل." }, managerPermissions, true),
    template("food.production-supervisor", "OPERATOR", "BRANCH", { en: "Production supervisor", ar: "مشرف إنتاج" }, { en: "Creates production orders and releases reviewed output.", ar: "ينشئ أوامر الإنتاج ويعتمد المخرجات المراجعة." }, [...inventoryOperatorPermissions, "manufacturing", "manufacturingCreate", "manufacturingApprove"]),
    template("food.warehouse-operator", "OPERATOR", "BRANCH", { en: "Warehouse operator", ar: "أمين مخزن" }, { en: "Receives, issues, transfers, and counts materials.", ar: "يستلم ويصرف ويحوّل ويجرد المواد." }, inventoryOperatorPermissions),
    template("food.quality-viewer", "VIEWER", "BRANCH", { en: "Quality reviewer", ar: "مراجع جودة" }, { en: "Reviews production, batches, expiry, and reports without posting.", ar: "يراجع الإنتاج والتشغيلات والصلاحية والتقارير دون ترحيل." }, [...viewPermissions, "manufacturing"]),
  ],
  GENERAL_MANUFACTURING: [
    template("manufacturing.plant-manager", "MANAGER", "TENANT", { en: "Plant manager", ar: "مدير المصنع" }, { en: "Owns production, inventory, approvals, and reporting.", ar: "يدير الإنتاج والمخزون والاعتمادات والتقارير." }, managerPermissions, true),
    template("manufacturing.production-supervisor", "OPERATOR", "BRANCH", { en: "Production supervisor", ar: "مشرف إنتاج" }, { en: "Plans production and manages material consumption.", ar: "يخطط الإنتاج ويدير استهلاك المواد." }, [...inventoryOperatorPermissions, "manufacturing", "manufacturingCreate", "manufacturingApprove"]),
    template("manufacturing.warehouse-operator", "OPERATOR", "BRANCH", { en: "Warehouse operator", ar: "أمين مخزن" }, { en: "Handles receiving, delivery, transfers, and counts.", ar: "ينفذ الاستلام والتسليم والتحويل والجرد." }, inventoryOperatorPermissions),
    template("manufacturing.auditor", "VIEWER", "TENANT", { en: "Operations auditor", ar: "مراجع تشغيل" }, { en: "Read-only access to stock, production, and reports.", ar: "وصول للقراءة فقط للمخزون والإنتاج والتقارير." }, [...viewPermissions, "manufacturing"]),
  ],
  WHOLESALE: [
    template("wholesale.manager", "MANAGER", "TENANT", { en: "Wholesale manager", ar: "مدير الجملة" }, { en: "Runs purchasing, sales, stock, finance, and reporting.", ar: "يدير الشراء والبيع والمخزون والمالية والتقارير." }, managerPermissions, true),
    template("wholesale.sales-operator", "OPERATOR", "BRANCH", { en: "Sales operator", ar: "مسؤول مبيعات" }, { en: "Creates customer orders, delivery, and payments.", ar: "ينشئ طلبات العملاء والتسليم والمدفوعات." }, ["dashboard", "products", "stock", "stockOutView", "stockOutCreate", "parties", "partiesCreate", "partiesEdit", "ledger", "paymentsCreate"]),
    template("wholesale.warehouse-operator", "OPERATOR", "BRANCH", { en: "Warehouse operator", ar: "أمين مخزن" }, { en: "Controls goods receipt, issue, transfer, and counts.", ar: "يتحكم في استلام وصرف وتحويل وجرد البضائع." }, inventoryOperatorPermissions),
    template("wholesale.accountant", "OPERATOR", "TENANT", { en: "Accountant", ar: "محاسب" }, { en: "Manages ledgers, payments, statements, and financial reports.", ar: "يدير الأستاذ والمدفوعات وكشوف الحساب والتقارير المالية." }, financePermissions),
  ],
  RETAIL: [
    template("retail.store-manager", "MANAGER", "TENANT", { en: "Store manager", ar: "مدير المتجر" }, { en: "Runs store operations, inventory, finance, and reporting.", ar: "يدير تشغيل المتجر والمخزون والمالية والتقارير." }, managerPermissions, true),
    template("retail.cashier", "OPERATOR", "BRANCH", { en: "Cashier", ar: "كاشير" }, { en: "Handles sales, customers, and payment collection.", ar: "ينفذ المبيعات والعملاء وتحصيل المدفوعات." }, ["dashboard", "products", "stock", "stockOutView", "stockOutCreate", "parties", "partiesCreate", "ledger", "paymentsCreate"]),
    template("retail.stock-controller", "OPERATOR", "BRANCH", { en: "Stock controller", ar: "مراقب مخزون" }, { en: "Manages receiving, transfers, counts, and replenishment.", ar: "يدير الاستلام والتحويل والجرد وإعادة التوريد." }, [...inventoryOperatorPermissions, "stockAdjustCreate"]),
    template("retail.auditor", "VIEWER", "TENANT", { en: "Retail auditor", ar: "مراجع متاجر" }, { en: "Read-only access to operations and management reports.", ar: "وصول للقراءة فقط للتشغيل وتقارير الإدارة." }, viewPermissions),
  ],
  RESTAURANT: [
    template("restaurant.manager", "MANAGER", "TENANT", { en: "Restaurant manager", ar: "مدير المطعم" }, { en: "Runs purchasing, stock, payments, and management reports.", ar: "يدير المشتريات والمخزون والمدفوعات وتقارير الإدارة." }, managerPermissions, true),
    template("restaurant.front-of-house", "OPERATOR", "BRANCH", { en: "Front-of-house operator", ar: "مسؤول صالة" }, { en: "Handles customer issues, sales, and payments.", ar: "ينفذ طلبات العملاء والمبيعات والمدفوعات." }, ["dashboard", "products", "stock", "stockOutView", "stockOutCreate", "parties", "paymentsCreate"]),
    template("restaurant.kitchen-inventory", "OPERATOR", "BRANCH", { en: "Kitchen inventory", ar: "مخزون المطبخ" }, { en: "Controls ingredients, receiving, issues, and waste adjustments.", ar: "يتابع المكونات والاستلام والصرف وتسويات الهالك." }, [...inventoryOperatorPermissions, "stockAdjustCreate"]),
    template("restaurant.accountant", "OPERATOR", "TENANT", { en: "Accountant", ar: "محاسب" }, { en: "Manages payments, ledgers, and financial reports.", ar: "يدير المدفوعات والأستاذ والتقارير المالية." }, financePermissions),
  ],
  GENERAL: [
    template("general.operations-manager", "MANAGER", "TENANT", { en: "Operations manager", ar: "مدير عمليات" }, { en: "Broad control over operations, finance, and reporting.", ar: "تحكم واسع في التشغيل والمالية والتقارير." }, managerPermissions, true),
    template("general.operator", "OPERATOR", "BRANCH", { en: "Operations user", ar: "مستخدم تشغيل" }, { en: "Handles daily catalog, parties, and inventory work.", ar: "ينفذ أعمال الكتالوج والأطراف والمخزون اليومية." }, inventoryOperatorPermissions),
    template("general.accountant", "OPERATOR", "TENANT", { en: "Accountant", ar: "محاسب" }, { en: "Manages ledgers, payments, statements, and reports.", ar: "يدير الأستاذ والمدفوعات وكشوف الحساب والتقارير." }, financePermissions),
    template("general.viewer", "VIEWER", "TENANT", { en: "Read-only viewer", ar: "مستخدم قراءة فقط" }, { en: "Views operational dashboards and reports without changes.", ar: "يعرض لوحات التشغيل والتقارير دون تعديل." }, viewPermissions),
  ],
};

export function getIndustryRoleTemplates(industry: IndustryProfileKey) {
  return [tenantAdmin, ...(industryTemplates[industry] ?? industryTemplates.GENERAL)];
}

export function findIndustryRoleTemplate(industry: IndustryProfileKey, key: string) {
  return getIndustryRoleTemplates(industry).find((item) => item.key === key) ?? null;
}

export function defaultIndustryRoleTemplate(industry: IndustryProfileKey) {
  const templates = getIndustryRoleTemplates(industry);
  return templates.find((item) => item.recommended) ?? templates[1] ?? templates[0];
}
