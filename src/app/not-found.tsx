import type { Metadata } from "next";
import { siteDescription, siteName } from "@/shared/config/metadata";
import NotFoundContent from "./not-found-content";

export const metadata: Metadata = {
  title: `Page not found | ${siteName}`,
  description: siteDescription,
  alternates: { canonical: "/" },
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundContent />;
}
