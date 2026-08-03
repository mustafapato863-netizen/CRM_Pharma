import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isAdminPermissions } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getAssistantInsights } from "@/features/assistant/queries/get-assistant-insights";
import { AssistantInsightsPageClient } from "@/features/assistant/components/assistant-insights-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("assistantInsights");
  return createPageMetadata(t("title"), t("description"), {
    pathname: "/assistant-insights",
  });
}

export default async function AssistantInsightsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdminPermissions(session.user.permissions)) return <Unauthorized />;

  const data = await getAssistantInsights();
  const t = await getTranslations("assistantInsights");

  return (
    <PageShell>
      <AppPageHeader title={t("title")} description={t("description")} />
      <AssistantInsightsPageClient data={data} />
    </PageShell>
  );
}
