import type { SaaSPlan } from "@prisma/client";

export type BillingDuration = "MONTHLY" | "QUARTERLY" | "YEARLY";

export type PricingPlan = {
  plan: SaaSPlan;
  name: string;
  nameAr: string;
  eyebrow: string;
  eyebrowAr: string;
  description: string;
  descriptionAr: string;
  monthlyPrice: number;
  accent: "info" | "success" | "secondary";
  popular?: boolean;
  features: string[];
  featuresAr: string[];
};

export type PricingDuration = {
  key: BillingDuration;
  label: string;
  labelAr: string;
  months: number;
  discount: number;
};

export type PricingCatalog = {
  currency: "EGP";
  plans: PricingPlan[];
  durations: PricingDuration[];
};

export const pricingStorageKey = "pharmacy-crm:demo-pricing-catalog";

export const defaultPricingCatalog: PricingCatalog = {
  currency: "EGP",
  durations: [
    { key: "MONTHLY", label: "Monthly", labelAr: "شهري", months: 1, discount: 0 },
    { key: "QUARTERLY", label: "Quarterly", labelAr: "ربع سنوي", months: 3, discount: 10 },
    { key: "YEARLY", label: "Yearly", labelAr: "سنوي", months: 12, discount: 20 },
  ],
  plans: [
    {
      plan: "STARTER",
      name: "Basic",
      nameAr: "الأساسية",
      eyebrow: "Start lean",
      eyebrowAr: "ابدأ ببساطة",
      description: "The essentials for a focused small team.",
      descriptionAr: "كل الأساسيات لفريق صغير يعمل بتركيز.",
      monthlyPrice: 299,
      accent: "info",
      features: ["3 active users", "1 branch and warehouse", "Core inventory and invoices"],
      featuresAr: ["3 مستخدمين نشطين", "فرع ومخزن واحد", "المخزون والفواتير الأساسية"],
    },
    {
      plan: "GROWTH",
      name: "Familiar",
      nameAr: "المتقدمة",
      eyebrow: "Most recommended",
      eyebrowAr: "الأكثر ترشيحًا",
      description: "The balanced workspace for growing operations.",
      descriptionAr: "الخيار المتوازن للعمليات التي تنمو باستمرار.",
      monthlyPrice: 799,
      accent: "success",
      popular: true,
      features: ["15 active users", "Multi-location operations", "Manufacturing and advanced reports"],
      featuresAr: ["15 مستخدمًا نشطًا", "تشغيل متعدد المواقع", "التصنيع والتقارير المتقدمة"],
    },
    {
      plan: "ADVANCED",
      name: "Premium",
      nameAr: "المميزة",
      eyebrow: "Scale with confidence",
      eyebrowAr: "توسع بثقة",
      description: "Flexible capacity and advanced support for serious teams.",
      descriptionAr: "مرونة أعلى ودعم متقدم للفرق الكبيرة.",
      monthlyPrice: 1499,
      accent: "secondary",
      features: ["Unlimited operating capacity", "Advanced assistant capabilities", "Quality and growth controls"],
      featuresAr: ["سعة تشغيلية غير محدودة", "قدرات مساعد متقدمة", "ضوابط الجودة والنمو"],
    },
  ],
};

export function calculateDurationPrice(monthlyPrice: number, duration: PricingDuration) {
  const gross = monthlyPrice * duration.months;
  const discountValue = gross * (Math.max(0, Math.min(duration.discount, 100)) / 100);
  return {
    gross,
    discountValue,
    total: gross - discountValue,
    monthlyEquivalent: (gross - discountValue) / duration.months,
  };
}

export function getPricingPlan(catalog: PricingCatalog, plan: SaaSPlan) {
  return catalog.plans.find((item) => item.plan === plan) ?? catalog.plans[0];
}
