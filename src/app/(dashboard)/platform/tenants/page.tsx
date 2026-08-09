import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { PageShell } from "@/components/page-shell";
import { Unauthorized } from "@/components/unauthorized";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getPlatformTenantWorkspace } from "@/core/saas/actions";
import { PlatformTenantsWorkspace } from "@/core/saas/components/platform-tenants-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Platform Tenants", "Manage SaaS plans, subscriptions, and tenant support actions.", { pathname: "/platform/tenants" });
}

export default async function PlatformTenantsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  let tenants: Awaited<ReturnType<typeof getPlatformTenantWorkspace>> | null = null;
  let isArabic = false;
  try {
    tenants = await getPlatformTenantWorkspace();
    isArabic = (await getLocale()) === "ar";
  } catch {
    return <PageShell><Unauthorized /></PageShell>;
  }

  if (!tenants) return <PageShell><Unauthorized /></PageShell>;

  return (
    <PageShell>
      <AppPageHeader
        title={isArabic ? "إدارة المنصة" : "Platform tenants"}
        description={isArabic ? "تحكم في الخطط واستعادة مساحات العملاء بأمان دون حذف بيانات العمل." : "Manage plan state and safe tenant recovery without deleting business data."}
      />
      <PlatformTenantsWorkspace
        tenants={tenants.map((tenant) => ({
          id: tenant.id,
          displayName: tenant.displayName,
          slug: tenant.slug,
          industryProfile: tenant.industryProfile,
          status: tenant.status,
          subscription: tenant.subscription ? { plan: tenant.subscription.plan, status: tenant.subscription.status } : null,
          _count: tenant._count,
        }))}
      />
    </PageShell>
  );
}
