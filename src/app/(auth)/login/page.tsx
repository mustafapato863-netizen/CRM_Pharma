import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { siteDescription, siteName } from "@/shared/config/metadata";
import LoginForm from "./login-form";

// Keep public login metadata static so crawlers can read it from the initial head.
export const metadata: Metadata = {
  title: `Sign in | ${siteName}`,
  description: siteDescription,
  alternates: { canonical: "/login" },
  openGraph: {
    type: "website",
    url: "/login",
    siteName,
    title: `Sign in | ${siteName}`,
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: `Sign in | ${siteName}`,
    description: siteDescription,
  },
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <Suspense fallback={<div />}>
      <LoginForm />
    </Suspense>
  );
}
