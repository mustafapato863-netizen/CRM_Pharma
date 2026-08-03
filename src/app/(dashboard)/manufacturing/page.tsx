import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getManufacturingWorkspace } from "@/core/manufacturing";
import { ManufacturingWorkspace } from "@/core/manufacturing/components/manufacturing-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Manufacturing", "BOMs, production orders, material consumption, yield, waste, and quality release.", { pathname: "/manufacturing" });
}

export default async function ManufacturingPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "manufacturing")) return <Unauthorized />;
  const workspace = await getManufacturingWorkspace();
  const locale = (await getLocale()) as "en" | "ar";

  return (
    <PageShell>
      <AppPageHeader
        title={locale === "ar" ? "التصنيع" : "Manufacturing"}
        description={locale === "ar" ? "قوائم المواد وأوامر الإنتاج والاستهلاك والجودة." : "BOMs, production orders, consumption, yield, waste, and quality release."}
      />
      <ManufacturingWorkspace
        locale={locale}
        boms={workspace.boms}
        orders={workspace.orders}
        items={workspace.items}
        warehouses={workspace.warehouses}
        canManage={hasPermission(session.user.permissions, "manufacturingCreate")}
        canApprove={hasPermission(session.user.permissions, "manufacturingApprove")}
      />
    </PageShell>
  );
}
