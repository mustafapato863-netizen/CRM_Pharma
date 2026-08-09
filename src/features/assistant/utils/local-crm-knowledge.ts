import "server-only";

import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import { calculateBatchQuantity } from "@/features/batches/utils/quantity";
import { normalizeAssistantText, type AssistantLocale } from "../faq/faq-matcher";

export type LocalCrmIntent =
  | "dashboard"
  | "productStock"
  | "productLookup"
  | "lowStock"
  | "expiry"
  | "partyBalance"
  | "movements"
  | "dues";

export type LocalCrmAnswer = {
  intent: LocalCrmIntent;
  text: string;
};

const ARABIC = {
  stock: "\u0645\u062e\u0632\u0648\u0646",
  inventory: "\u0627\u0644\u0645\u062e\u0632\u0648\u0646",
  quantity: "\u0643\u0645\u064a\u0629",
  available: "\u0645\u062a\u0627\u062d",
  product: "\u0645\u0646\u062a\u062c",
  products: "\u0645\u0646\u062a\u062c\u0627\u062a",
  expiry: "\u0635\u0644\u0627\u062d\u064a\u0629",
  expired: "\u0645\u0646\u062a\u0647\u064a",
  balance: "\u0631\u0635\u064a\u062f",
  customer: "\u0639\u0645\u064a\u0644",
  supplier: "\u0645\u0648\u0631\u062f",
  movement: "\u062d\u0631\u0643\u0629",
  movements: "\u062d\u0631\u0643\u0627\u062a",
  due: "\u0645\u0633\u062a\u062d\u0642",
  overdue: "\u0645\u062a\u0623\u062e\u0631",
  invoice: "\u0641\u0627\u062a\u0648\u0631\u0629",
  summary: "\u0645\u0644\u062e\u0635",
  dashboard: "\u0644\u0648\u062d\u0629",
  today: "\u0627\u0644\u064a\u0648\u0645",
  low: "\u0642\u0644\u064a\u0644",
};

const QUERY_STOP_WORDS = [
  "a",
  "an",
  "and",
  "are",
  "available",
  "balance",
  "balances",
  "batch",
  "batches",
  "can",
  "count",
  "customer",
  "current",
  "do",
  "does",
  "expiry",
  "expired",
  "find",
  "for",
  "from",
  "give",
  "how",
  "i",
  "in",
  "inventory",
  "is",
  "latest",
  "low",
  "me",
  "my",
  "of",
  "on",
  "or",
  "please",
  "product",
  "products",
  "quantity",
  "recent",
  "receivable",
  "show",
  "stock",
  "supplier",
  "the",
  "to",
  "total",
  "what",
  "who",
  "which",
  "with",
  "you",
  "your",
  "owe",
  "owes",
  "payable",
  ARABIC.stock,
  ARABIC.inventory,
  ARABIC.quantity,
  ARABIC.available,
  ARABIC.product,
  ARABIC.products,
  ARABIC.expiry,
  ARABIC.expired,
  ARABIC.balance,
  ARABIC.customer,
  ARABIC.supplier,
  ARABIC.movement,
  ARABIC.movements,
  ARABIC.due,
  ARABIC.overdue,
  ARABIC.invoice,
  ARABIC.summary,
  ARABIC.dashboard,
  ARABIC.today,
  ARABIC.low,
];

function includesAny(value: string, terms: string[], locale: AssistantLocale) {
  return terms.some((term) => value.includes(normalizeAssistantText(term, locale)));
}

function detectIntent(prompt: string, locale: AssistantLocale): LocalCrmIntent | null {
  const normalized = normalizeAssistantText(prompt, locale);
  if (!normalized) return null;

  const has = (...terms: string[]) => includesAny(normalized, terms, locale);
  const hasHowToLanguage = has(
    "how to",
    "how do i",
    "add",
    "create",
    "record",
    "edit",
    "delete",
    "\u0643\u064a\u0641 \u0627\u0636\u064a\u0641",
    "\u0643\u064a\u0641 \u0627\u0633\u062c\u0644",
  );

  if (has("expiry", "expiring", "expired", "near expiry", ARABIC.expiry, ARABIC.expired)) {
    return "expiry";
  }

  if (has("low stock", "out of stock", "running low", ARABIC.low, "\u0646\u0627\u0642\u0635")) {
    return "lowStock";
  }

  if (has("balance", "owes", "owe", "receivable", "payable", ARABIC.balance, "\u0645\u062f\u064a\u0648\u0646\u064a\u0629")) {
    return "partyBalance";
  }

  if (has("movement", "movements", "stock in", "stock out", "history", "recent", ARABIC.movement, ARABIC.movements)) {
    return "movements";
  }

  if (has("due", "dues", "overdue", "payment", "payments", "invoice", "invoices", ARABIC.due, ARABIC.overdue, ARABIC.invoice)) {
    return "dues";
  }

  if (
    has("how many products", "product count", "total products") ||
    (has("dashboard", "overview", "summary", "today", ARABIC.summary, ARABIC.dashboard, ARABIC.today) &&
      !has("stock", "inventory", ARABIC.stock, ARABIC.inventory))
  ) {
    return "dashboard";
  }

  if (has("stock", "inventory", "quantity", "available", "how many", ARABIC.stock, ARABIC.inventory, ARABIC.quantity, ARABIC.available) && !hasHowToLanguage) {
    return "productStock";
  }

  if (has("product", "products", "medicine", "medication", "details", "information", "find", "search", ARABIC.product, ARABIC.products) && !hasHowToLanguage) {
    return "productLookup";
  }

  return null;
}

function queryTerms(prompt: string, locale: AssistantLocale) {
  const normalized = normalizeAssistantText(prompt, locale);
  const stopWords = new Set(QUERY_STOP_WORDS.map((word) => normalizeAssistantText(word, locale)));

  return [...new Set(normalized.split(" "))].filter(
    (token) => token.length > 1 && !stopWords.has(token) && !/^\d+$/.test(token),
  ).slice(0, 6);
}

function formatQuantity(value: number, locale: AssistantLocale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: number, locale: AssistantLocale, currency: string) {
  try {
    return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${formatQuantity(value, locale)} ${currency}`;
  }
}

function formatDate(value: Date, locale: AssistantLocale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
  }).format(value);
}

function permissionMessage(locale: AssistantLocale) {
  return locale === "ar"
    ? "أستطيع شرح هذه الصفحة، لكن حسابك لا يملك صلاحية عرض هذه البيانات. اطلب من المسؤول مراجعة صلاحيات الحساب."
    : "I can explain this area, but your account does not have permission to view this data. Ask an administrator to review your access.";
}

function noMatchMessage(locale: AssistantLocale, subject: "product" | "party") {
  if (locale === "ar") {
    return subject === "product"
      ? "لم أجد منتجاً نشطاً مطابقاً في قاعدة البيانات الحالية. جرّب اسم المنتج أو الكود بشكل أقصر."
      : "لم أجد عميلاً أو مورداً مطابقاً في قاعدة البيانات الحالية. جرّب الاسم أو الكود بشكل أقصر.";
  }

  return subject === "product"
    ? "I could not find an active matching product in the current database. Try a shorter product name or code."
    : "I could not find a matching customer or supplier in the current database. Try a shorter name or code.";
}

function productWhere(terms: string[]) {
  return terms.flatMap((term) => [
    { name: { contains: term, mode: "insensitive" as const } },
    { searchName: { contains: term, mode: "insensitive" as const } },
    { code: { contains: term, mode: "insensitive" as const } },
  ]);
}

function partyWhere(terms: string[]) {
  return terms.flatMap((term) => [
    { name: { contains: term, mode: "insensitive" as const } },
    { nameEn: { contains: term, mode: "insensitive" as const } },
    { searchName: { contains: term, mode: "insensitive" as const } },
    { code: { contains: term, mode: "insensitive" as const } },
  ]);
}

function sumProductQuantity(product: {
  batches: Array<{
    openingQty: Parameters<typeof calculateBatchQuantity>[0]["openingQty"];
    stockMovements: Array<{ type: string; quantity: Parameters<typeof calculateBatchQuantity>[0]["openingQty"] }>;
  }>;
}) {
  return product.batches.reduce(
    (total, batch) => total + Number(calculateBatchQuantity(batch)),
    0,
  );
}

function accessForIntent(intent: LocalCrmIntent, permissions: unknown) {
  switch (intent) {
    case "dashboard":
      return hasPermission(permissions, "dashboard");
    case "productLookup":
      return hasPermission(permissions, "products") || hasPermission(permissions, "stock");
    case "productStock":
    case "lowStock":
      return hasPermission(permissions, "stock") || hasPermission(permissions, "products") || hasPermission(permissions, "dashboard");
    case "expiry":
      return hasPermission(permissions, "expiryAlerts") || hasPermission(permissions, "stock") || hasPermission(permissions, "dashboard");
    case "partyBalance":
      return hasPermission(permissions, "parties") || hasPermission(permissions, "ledger");
    case "movements":
      return hasPermission(permissions, "stock") || hasPermission(permissions, "reports");
    case "dues":
      return hasPermission(permissions, "ledger") || hasPermission(permissions, "dashboard");
  }
}

async function getTenantCurrency(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { currency: true },
  });
  return tenant?.currency ?? "EGP";
}

async function answerDashboard(tenantId: string, locale: AssistantLocale) {
  const now = new Date();
  const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const [products, batches, expiring, expired, receivable, payable] = await Promise.all([
    prisma.product.count({ where: { tenantId, isActive: true } }),
    prisma.batch.count({ where: { tenantId } }),
    prisma.batch.count({ where: { tenantId, expiryDate: { gte: now, lte: inThirtyDays } } }),
    prisma.batch.count({ where: { tenantId, expiryDate: { lt: now } } }),
    prisma.ledgerEntry.aggregate({
      where: { tenantId, type: "CUSTOMER_BALANCE", status: { in: ["PENDING", "PARTIAL"] } },
      _sum: { amount: true },
    }),
    prisma.ledgerEntry.aggregate({
      where: { tenantId, type: "SUPPLIER_BALANCE", status: { in: ["PENDING", "PARTIAL"] } },
      _sum: { amount: true },
    }),
  ]);
  const currency = await getTenantCurrency(tenantId);

  if (locale === "ar") {
    return `ملخص مباشر من قاعدة البيانات:\n- المنتجات النشطة: ${formatQuantity(products, locale)}\n- التشغيلات: ${formatQuantity(batches, locale)}\n- تنتهي خلال 30 يوماً: ${formatQuantity(expiring, locale)}\n- منتهية الصلاحية: ${formatQuantity(expired, locale)}\n- مستحقات العملاء: ${formatCurrency(Number(receivable._sum.amount ?? 0), locale, currency)}\n- مستحقات الموردين: ${formatCurrency(Number(payable._sum.amount ?? 0), locale, currency)}\n\nتم الحساب الآن من بيانات مؤسستك الحالية.`;
  }

  return `Live database summary:\n- Active products: ${formatQuantity(products, locale)}\n- Batches: ${formatQuantity(batches, locale)}\n- Expiring within 30 days: ${formatQuantity(expiring, locale)}\n- Expired batches: ${formatQuantity(expired, locale)}\n- Customer receivables: ${formatCurrency(Number(receivable._sum.amount ?? 0), locale, currency)}\n- Supplier payables: ${formatCurrency(Number(payable._sum.amount ?? 0), locale, currency)}\n\nCalculated now from your current tenant data.`;
}

async function findProducts(tenantId: string, prompt: string, locale: AssistantLocale) {
  const terms = queryTerms(prompt, locale);
  if (!terms.length) return [];

  return prisma.product.findMany({
    where: { tenantId, isActive: true, OR: productWhere(terms) },
    select: {
      id: true,
      code: true,
      name: true,
      unit: true,
      batches: {
        take: 100,
        orderBy: [{ expiryDate: "asc" }, { batchNumber: "asc" }],
        select: {
          batchNumber: true,
          expiryDate: true,
          openingQty: true,
          stockMovements: { select: { type: true, quantity: true } },
        },
      },
    },
    orderBy: { name: "asc" },
    take: 8,
  });
}

async function answerProduct(tenantId: string, prompt: string, locale: AssistantLocale, detail: boolean) {
  const terms = queryTerms(prompt, locale);
  const products = await findProducts(tenantId, prompt, locale);
  if (!products.length && !terms.length) {
    const [activeProducts, batches] = await Promise.all([
      prisma.product.count({ where: { tenantId, isActive: true } }),
      prisma.batch.count({ where: { tenantId } }),
    ]);
    return locale === "ar"
      ? `نظرة عامة على المخزون: ${formatQuantity(activeProducts, locale)} منتج نشط و${formatQuantity(batches, locale)} تشغيلات. اذكر اسم المنتج أو الكود للحصول على الكمية الحالية بدقة.`
      : `Inventory overview: ${formatQuantity(activeProducts, locale)} active products and ${formatQuantity(batches, locale)} batches. Mention a product name or code for an exact current quantity.`;
  }
  if (!products.length) return noMatchMessage(locale, "product");

  const rows = products.map((product) => {
    const quantity = sumProductQuantity(product);
    const availableBatches = product.batches.filter((batch) => Number(calculateBatchQuantity(batch)) > 0);
    const nextExpiry = availableBatches.find((batch) => batch.expiryDate);
    const batchText = detail
      ? `, ${formatQuantity(availableBatches.length, locale)} available batch${availableBatches.length === 1 ? "" : "es"}`
      : "";
    const expiryText = detail && nextExpiry?.expiryDate
      ? `, next expiry ${formatDate(nextExpiry.expiryDate, locale)}`
      : "";
    return `- ${product.name} (${product.code}): ${formatQuantity(quantity, locale)} ${product.unit}${batchText}${expiryText}`;
  });

  if (locale === "ar") {
    return `بيانات المنتجات الحالية من قاعدة البيانات:\n${rows.join("\n")}\n\nالكميات محسوبة من الكمية الافتتاحية وحركات المخزون، وليست قيمة ثابتة على المنتج.`;
  }

  return `Current product data from the database:\n${rows.join("\n")}\n\nQuantities are calculated from opening quantities and stock movements, not from a manually stored product total.`;
}

async function answerLowStock(tenantId: string, locale: AssistantLocale) {
  const products = await prisma.product.findMany({
    where: { tenantId, isActive: true },
    select: {
      code: true,
      name: true,
      unit: true,
      batches: {
        take: 100,
        select: {
          openingQty: true,
          stockMovements: { select: { type: true, quantity: true } },
        },
      },
    },
    orderBy: { name: "asc" },
    take: 250,
  });
  const lowStock = products
    .map((product) => ({ ...product, quantity: sumProductQuantity(product) }))
    .filter((product) => product.quantity > 0 && product.quantity <= 10)
    .slice(0, 10);

  if (!lowStock.length) {
    return locale === "ar"
      ? "لا توجد منتجات نشطة بكمية موجبة تساوي 10 وحدات أو أقل حالياً."
      : "No active products with a positive quantity of 10 units or less were found.";
  }

  const rows = lowStock.map((product) => `- ${product.name} (${product.code}): ${formatQuantity(product.quantity, locale)} ${product.unit}`);
  return locale === "ar"
    ? `منتجات منخفضة المخزون (10 وحدات أو أقل):\n${rows.join("\n")}`
    : `Low-stock products (10 units or less):\n${rows.join("\n")}`;
}

async function answerExpiry(tenantId: string, prompt: string, locale: AssistantLocale) {
  const normalized = normalizeAssistantText(prompt, locale);
  const isExpiredOnly = includesAny(normalized, ["expired", "already expired", ARABIC.expired], locale);
  const now = new Date();
  const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const batches = await prisma.batch.findMany({
    where: {
      tenantId,
      product: { isActive: true },
      expiryDate: isExpiredOnly ? { lt: now } : { lte: inThirtyDays },
    },
    select: {
      batchNumber: true,
      expiryDate: true,
      openingQty: true,
      product: { select: { name: true, code: true, unit: true } },
      stockMovements: { select: { type: true, quantity: true } },
    },
    orderBy: { expiryDate: "asc" },
    take: 20,
  });
  const available = batches
    .map((batch) => ({ ...batch, quantity: Number(calculateBatchQuantity(batch)) }))
    .filter((batch) => batch.quantity > 0)
    .slice(0, 10);

  if (!available.length) {
    return isExpiredOnly
      ? locale === "ar" ? "لا توجد تشغيلات منتهية وبها كمية متاحة حالياً." : "No expired batches with available stock were found."
      : locale === "ar" ? "لا توجد تشغيلات منتهية أو قريبة من الانتهاء وبها كمية متاحة خلال 30 يوماً." : "No expired or next-30-day batches with available stock were found.";
  }

  const rows = available.map((batch) => {
    const label = batch.expiryDate && batch.expiryDate < now ? "expired" : "expires";
    return `- ${batch.product.name} (${batch.product.code}), batch ${batch.batchNumber}: ${formatQuantity(batch.quantity, locale)} ${batch.product.unit}, ${label} ${formatDate(batch.expiryDate!, locale)}`;
  });
  return locale === "ar"
    ? `تنبيهات الصلاحية المباشرة:\n${rows.join("\n")}\n\nراجع التشغيلات قبل البيع أو سجّل حركة تالفة/مرتجع حسب الإجراء الصحيح.`
    : `Live expiry alerts:\n${rows.join("\n")}\n\nReview these batches before sale and record a damaged movement or return through the correct workflow.`;
}

async function answerPartyBalance(tenantId: string, prompt: string, locale: AssistantLocale) {
  const terms = queryTerms(prompt, locale).filter((term) => !["who", "owes", "owe", "receivable", "payable"].includes(term));
  const parties = await prisma.party.findMany({
    where: {
      tenantId,
      isActive: true,
      ...(terms.length ? { OR: partyWhere(terms) } : {}),
    },
    select: { id: true, code: true, name: true, nameEn: true, type: true, openingBalance: true },
    orderBy: { name: "asc" },
    take: terms.length ? 8 : 10,
  });
  if (!parties.length) return noMatchMessage(locale, "party");

  const entries = await prisma.ledgerEntry.findMany({
    where: { tenantId, partyId: { in: parties.map((party) => party.id) } },
    select: { partyId: true, type: true, amount: true },
  });
  const entriesByParty = new Map<string, number>();
  for (const entry of entries) {
    const signed = entry.type === "SUPPLIER_BALANCE" || entry.type === "DUE_PAYMENT" ? -Number(entry.amount) : Number(entry.amount);
    entriesByParty.set(entry.partyId, (entriesByParty.get(entry.partyId) ?? 0) + signed);
  }
  const currency = await getTenantCurrency(tenantId);
  const rows = parties.map((party) => {
    const balance = Number(party.openingBalance) + (entriesByParty.get(party.id) ?? 0);
    const state = balance > 0 ? "receivable" : balance < 0 ? "payable" : "settled";
    return `- ${party.name}${party.nameEn ? ` (${party.nameEn})` : ""} [${party.code}]: ${formatCurrency(Math.abs(balance), locale, currency)} ${state}`;
  });

  return locale === "ar"
    ? `أرصدة العملاء والموردين الحالية:\n${rows.join("\n")}\n\nالرصيد الموجب مستحق للمنشأة، والسالب مستحق على المنشأة.`
    : `Current customer and supplier balances:\n${rows.join("\n")}\n\nA positive balance is receivable by the business; a negative balance is payable by the business.`;
}

async function answerMovements(tenantId: string, prompt: string, locale: AssistantLocale) {
  const terms = queryTerms(prompt, locale);
  const movements = await prisma.stockMovement.findMany({
    where: {
      tenantId,
      ...(terms.length ? { product: { OR: productWhere(terms) } } : {}),
    },
    select: {
      type: true,
      quantity: true,
      movementAt: true,
      reference: true,
      product: { select: { name: true, code: true, unit: true } },
      batch: { select: { batchNumber: true } },
      party: { select: { name: true } },
    },
    orderBy: [{ movementAt: "desc" }, { id: "desc" }],
    take: 8,
  });
  if (!movements.length) {
    return locale === "ar" ? "لا توجد حركات مخزون مطابقة حالياً." : "No matching stock movements were found.";
  }

  const labels: Record<string, [string, string]> = {
    STOCK_IN: ["stock in", "دخول مخزون"],
    STOCK_OUT: ["stock out", "خروج مخزون"],
    RETURN: ["return", "مرتجع"],
    DAMAGED: ["damaged", "تالف"],
    ADJUSTMENT: ["adjustment", "تسوية"],
  };
  const rows = movements.map((movement) => {
    const label = labels[movement.type]?.[locale === "ar" ? 1 : 0] ?? movement.type;
    const batch = movement.batch ? `, batch ${movement.batch.batchNumber}` : "";
    const party = movement.party ? `, ${movement.party.name}` : "";
    return `- ${formatDate(movement.movementAt, locale)}: ${label} ${movement.product.name} (${movement.product.code}) ${formatQuantity(Number(movement.quantity), locale)} ${movement.product.unit}${batch}${party}${movement.reference ? ` — ${movement.reference}` : ""}`;
  });
  return locale === "ar" ? `آخر حركات المخزون:\n${rows.join("\n")}` : `Latest stock movements:\n${rows.join("\n")}`;
}

async function answerDues(tenantId: string, prompt: string, locale: AssistantLocale) {
  const normalized = normalizeAssistantText(prompt, locale);
  const isOverdue = includesAny(normalized, ["overdue", "late", ARABIC.overdue, "\u0645\u062a\u0627\u062e\u0631"], locale);
  const entries = await prisma.ledgerEntry.findMany({
    where: {
      tenantId,
      amount: { gt: 0 },
      status: isOverdue ? "OVERDUE" : { in: ["PENDING", "PARTIAL", "OVERDUE"] },
    },
    select: {
      amount: true,
      type: true,
      status: true,
      dueDate: true,
      notes: true,
      party: { select: { name: true, code: true } },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    take: 10,
  });
  if (!entries.length) {
    return isOverdue
      ? locale === "ar" ? "لا توجد أرصدة متأخرة حالياً." : "No overdue balances were found."
      : locale === "ar" ? "لا توجد أرصدة مستحقة غير مسددة حالياً." : "No unpaid due balances were found.";
  }

  const currency = await getTenantCurrency(tenantId);
  const total = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);
  const rows = entries.map((entry) => {
    const type = entry.type === "SUPPLIER_BALANCE" ? "supplier payable" : entry.type === "CUSTOMER_BALANCE" ? "customer receivable" : "payment";
    const due = entry.dueDate ? `, due ${formatDate(entry.dueDate, locale)}` : "";
    return `- ${entry.party.name} (${entry.party.code}): ${formatCurrency(Number(entry.amount), locale, currency)} ${type}, ${entry.status.toLowerCase()}${due}`;
  });
  return locale === "ar"
    ? `المبالغ المستحقة ${isOverdue ? "المتأخرة " : "غير المسددة "}(${formatCurrency(total, locale, currency)}):\n${rows.join("\n")}`
    : `${isOverdue ? "Overdue" : "Unpaid due"} balances (${formatCurrency(total, locale, currency)}):\n${rows.join("\n")}`;
}

export async function findLocalCrmAnswer(prompt: string, locale: AssistantLocale): Promise<LocalCrmAnswer | null> {
  const intent = detectIntent(prompt, locale);
  if (!intent) return null;

  const [session, tenantContext] = await Promise.all([auth(), requireTenantContext()]);
  if (!accessForIntent(intent, session?.user?.permissions)) {
    return { intent, text: permissionMessage(locale) };
  }

  let text: string;
  switch (intent) {
    case "dashboard":
      text = await answerDashboard(tenantContext.tenantId, locale);
      break;
    case "productStock":
      text = await answerProduct(tenantContext.tenantId, prompt, locale, false);
      break;
    case "productLookup":
      text = await answerProduct(tenantContext.tenantId, prompt, locale, true);
      break;
    case "lowStock":
      text = await answerLowStock(tenantContext.tenantId, locale);
      break;
    case "expiry":
      text = await answerExpiry(tenantContext.tenantId, prompt, locale);
      break;
    case "partyBalance":
      text = await answerPartyBalance(tenantContext.tenantId, prompt, locale);
      break;
    case "movements":
      text = await answerMovements(tenantContext.tenantId, prompt, locale);
      break;
    case "dues":
      text = await answerDues(tenantContext.tenantId, prompt, locale);
      break;
  }

  return { intent, text };
}

export { detectIntent };
