import type { IndustryProfile } from "@prisma/client";

export type IndustryTemplate = {
  profile: IndustryProfile;
  modules: string[];
  categories: Array<{ slug: string; name: string }>;
  units: Array<{ code: string; name: string; symbol: string; conversionToBase: number; isBase: boolean }>;
};

export const industryTemplates: Record<IndustryProfile, IndustryTemplate> = {
  PHARMACY: {
    profile: "PHARMACY",
    modules: ["catalog", "stock", "purchases", "sales", "payments", "expiryAlerts"],
    categories: [{ slug: "medicines", name: "Medicines" }, { slug: "farm-supplies", name: "Farm supplies" }],
    units: [
      { code: "BOX", name: "Box", symbol: "box", conversionToBase: 1, isBase: true },
      { code: "BOTTLE", name: "Bottle", symbol: "bottle", conversionToBase: 1, isBase: false },
      { code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: false },
    ],
  },
  FOOD_MANUFACTURING: {
    profile: "FOOD_MANUFACTURING",
    modules: ["catalog", "stock", "operations", "manufacturing", "purchases", "sales", "quality"],
    categories: [{ slug: "raw-materials", name: "Raw materials" }, { slug: "finished-goods", name: "Finished goods" }, { slug: "packaging", name: "Packaging" }],
    units: [
      { code: "KG", name: "Kilogram", symbol: "kg", conversionToBase: 1, isBase: true },
      { code: "G", name: "Gram", symbol: "g", conversionToBase: 0.001, isBase: false },
      { code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: false },
    ],
  },
  GENERAL_MANUFACTURING: {
    profile: "GENERAL_MANUFACTURING",
    modules: ["catalog", "stock", "operations", "manufacturing", "purchases", "sales", "quality"],
    categories: [{ slug: "raw-materials", name: "Raw materials" }, { slug: "finished-goods", name: "Finished goods" }, { slug: "spare-parts", name: "Spare parts" }],
    units: [{ code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: true }, { code: "KG", name: "Kilogram", symbol: "kg", conversionToBase: 1, isBase: false }],
  },
  WHOLESALE: {
    profile: "WHOLESALE",
    modules: ["catalog", "stock", "operations", "purchases", "sales", "payments", "reports"],
    categories: [{ slug: "resale-goods", name: "Resale goods" }, { slug: "consumables", name: "Consumables" }],
    units: [{ code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: true }, { code: "BOX", name: "Box", symbol: "box", conversionToBase: 1, isBase: false }],
  },
  RETAIL: {
    profile: "RETAIL",
    modules: ["catalog", "stock", "operations", "purchases", "sales", "payments"],
    categories: [{ slug: "retail-goods", name: "Retail goods" }],
    units: [{ code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: true }],
  },
  RESTAURANT: {
    profile: "RESTAURANT",
    modules: ["catalog", "stock", "operations", "manufacturing", "purchases", "sales"],
    categories: [{ slug: "ingredients", name: "Ingredients" }, { slug: "menu-items", name: "Menu items" }, { slug: "packaging", name: "Packaging" }],
    units: [{ code: "KG", name: "Kilogram", symbol: "kg", conversionToBase: 1, isBase: true }, { code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: false }],
  },
  GENERAL: {
    profile: "GENERAL",
    modules: ["catalog", "stock", "operations", "purchases", "sales", "payments", "reports"],
    categories: [{ slug: "general", name: "General" }],
    units: [{ code: "PIECE", name: "Piece", symbol: "pcs", conversionToBase: 1, isBase: true }],
  },
};

export function getIndustryTemplate(profile: IndustryProfile) {
  return industryTemplates[profile] ?? industryTemplates.GENERAL;
}
