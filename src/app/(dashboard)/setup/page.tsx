import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getTenantSetup } from "@/core/onboarding";
import { TenantSetupWorkspace } from "@/core/onboarding/components/tenant-setup-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Company Setup", "Configure your industry profile, modules, defaults, and first warehouse.", { pathname: "/setup" });
}

export default async function SetupPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "setup")) return <Unauthorized />;
  const setup = await getTenantSetup();
  const locale = (await getLocale()) as "en" | "ar";
  const tenant = setup.tenant;
  if (!tenant) return <Unauthorized />;

  return (
    <PageShell>
      <AppPageHeader title={locale === "ar" ? "إعداد الشركة" : "Company Setup"} description={locale === "ar" ? "جهز النظام حسب نشاط الشركة قبل دعوة المستخدمين." : "Prepare the workspace for your industry before inviting users."} />
      <TenantSetupWorkspace locale={locale} initial={{ industryProfile: tenant.industryProfile, operatingMode: tenant.operatingMode, currency: tenant.currency, timezone: tenant.timezone, defaultLocale: tenant.defaultLocale, completed: Boolean(tenant.setupCompletedAt) }} />
    </PageShell>
  );
}
