import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { sapphireClinicalColors } from "@/theme/sapphire-clinical-colors";

export const siteName = "Pharmacy CRM";
export const siteDescription = "Premium pharmacy inventory and business management system.";
export const siteKeywords = [
  "Pharmacy CRM",
  "inventory management",
  "pharmacy software",
  "stock in",
  "stock out",
  "ledger",
  "reports",
];

export const browserThemeColor = sapphireClinicalColors.brand.primary.main;

const fallbackSiteUrl = "https://pharmacy-crm.local";

function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL;
  if (!configuredUrl) return fallbackSiteUrl;

  try {
    return new URL(configuredUrl).toString().replace(/\/$/, "");
  } catch {
    return fallbackSiteUrl;
  }
}

export const siteUrl = getSiteUrl();

export type PageMetadataOptions = {
  pathname?: string;
  locale?: string;
};

function normalizePathname(pathname: string) {
  const path = pathname.split(/[?#]/, 1)[0] || "/";
  return path.startsWith("/") ? path : `/${path}`;
}

export async function createPageMetadata(
  title: string,
  description = siteDescription,
  options: PageMetadataOptions = {},
): Promise<Metadata> {
  const pathname = normalizePathname(options.pathname ?? "/");
  const requestLocale = options.locale ?? (await getLocale());
  const locale = requestLocale.toLowerCase().startsWith("ar") ? "ar_EG" : "en_US";

  return {
    title,
    description,
    alternates: { canonical: pathname },
    openGraph: {
      type: "website",
      url: pathname,
      siteName,
      title,
      description,
      locale,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}
