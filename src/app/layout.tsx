import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { browserThemeColor, siteDescription, siteKeywords, siteName, siteUrl } from "@/shared/config/metadata";
import type { Locale } from "@/shared/config/translations";
import { getAppMessages } from "@/shared/config/messages";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: siteName,
    template: `%s · ${siteName}`,
  },
  description: siteDescription,
  keywords: siteKeywords,
  creator: "ZainX",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName,
    title: siteName,
    description: siteDescription,
  },
  robots: {
    index: false,
    follow: false,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
    shortcut: "/icons/favicon-32.png",
    other: [{ rel: "mask-icon", url: "/icons/mask-icon.svg", color: browserThemeColor }],
  },
  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: browserThemeColor,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-csp-nonce") ?? undefined;
  const storedLocale = cookieStore.get("pharmacy-crm:locale")?.value as Locale | undefined;
  const locale = storedLocale === "ar" ? "ar" : "en";
  const messages = getAppMessages(locale);
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="data-mui-color-scheme" defaultMode="system" modeStorageKey="pharmacy-crm:theme" nonce={nonce} />
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: siteName,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              description: siteDescription,
            }).replace(/</g, "\\u003c"),
          }}
        />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
