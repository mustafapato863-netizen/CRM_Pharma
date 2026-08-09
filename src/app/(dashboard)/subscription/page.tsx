import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getPlanDefinition } from "@/core/saas/plans";
import { getSubscriptionWorkspace } from "@/core/saas/actions";
import { SubscriptionWorkspace } from "@/core/saas/components/subscription-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Subscription", "Review your SaaS plan, trial status, and tenant usage.", { pathname: "/subscription" });
}

export default async function SubscriptionPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  let workspace: Awaited<ReturnType<typeof getSubscriptionWorkspace>> | null = null;
  let isArabic = false;
  let usage: Array<{ key: string; label: string; current: number; limit: number | null }> = [];

  try {
    workspace = await getSubscriptionWorkspace();
    const definition = getPlanDefinition(workspace.subscription.plan);
    const locale = (await getLocale()) as "en" | "ar";
    isArabic = locale === "ar";
    const usageLabels: Record<string, string> = isArabic
      ? { USERS: "المستخدمون", BRANCHES: "الفروع", WAREHOUSES: "المخازن", ITEMS: "الأصناف", PRODUCTION_ORDERS: "أوامر الإنتاج", STORAGE_MB: "التخزين MB" }
      : { USERS: "Users", BRANCHES: "Branches", WAREHOUSES: "Warehouses", ITEMS: "Items", PRODUCTION_ORDERS: "Production orders", STORAGE_MB: "Storage MB" };
    usage = Object.entries(workspace.usage).map(([key, current]) => ({
      key,
      label: usageLabels[key] ?? key.replaceAll("_", " "),
      current,
      limit: definition.limits[key as keyof typeof definition.limits],
    }));
  } catch {
    return <PageShell><Unauthorized /></PageShell>;
  }

  if (!workspace) return <PageShell><Unauthorized /></PageShell>;

  return (
    <PageShell>
      <AppPageHeader
        title={isArabic ? "الاشتراك" : "Subscription"}
        description={isArabic ? "اختر الخطة المناسبة وتابع الاستخدام وحالة التجربة." : "Choose the right plan and track usage and trial status."}
      />
      <SubscriptionWorkspace
        plan={workspace.subscription.plan}
        status={workspace.subscription.status}
        trialEndsAt={workspace.subscription.trialEndsAt?.toISOString() ?? null}
        usage={usage}
      />
    </PageShell>
  );
}
