import { assistantInsightsTranslations } from "./assistant-insights-translations";
import { translations, type Locale } from "./translations";

export function getAppMessages(locale: Locale) {
  const base = translations[locale];
  return {
    ...base,
    sidebar: {
      ...base.sidebar,
      counts: locale === "ar" ? "الجرد الفعلي" : "Stock Counts",
      orders: locale === "ar" ? "أوامر الشراء والبيع" : "Commercial Orders",
      paymentReconciliation: locale === "ar" ? "تسوية المدفوعات" : "Payment Reconciliation",
      operations: locale === "ar" ? "التشغيل العام" : "Operations Workspace",
      manufacturing: locale === "ar" ? "التصنيع" : "Manufacturing",
      setup: locale === "ar" ? "إعداد الشركة" : "Company Setup",
      catalog: locale === "ar" ? "الكتالوج العام" : "General Catalog",
      assistantInsights: locale === "ar" ? "تحليلات المساعد" : "AI Insights",
      subscription: locale === "ar" ? "الاشتراك" : "Subscription",
      platformTenants: locale === "ar" ? "مساحات العملاء" : "Platform Tenants",
      platform: locale === "ar" ? "إدارة المنصة" : "Platform",
      tenants: locale === "ar" ? "العملاء" : "Tenants",
    },
    assistantInsights: assistantInsightsTranslations[locale],
  };
}
