import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getStockCountWorkspace, StockCountsWorkspace } from "@/core/inventory/counts";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Physical Stock Counts", "Capture and approve warehouse stock counts with auditable inventory variances.", { pathname: "/inventory/counts" });
}

export default async function StockCountsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "stock")) return <Unauthorized />;

  const locale = (await getLocale()) as "en" | "ar";
  const workspace = await getStockCountWorkspace();

  return (
    <PageShell>
      <AppPageHeader
        title={locale === "ar" ? "الجرد الفعلي" : "Physical stock counts"}
        description={locale === "ar" ? "سجّل الكميات الفعلية واعتمد فروقات المخزون من خلال دورة مراجعة واضحة." : "Record actual quantities and approve stock variances through a clear review workflow."}
      />
      <StockCountsWorkspace
        locale={locale}
        warehouses={workspace.warehouses}
        itemsByWarehouse={workspace.itemsByWarehouse}
        counts={workspace.counts}
        canCreate={hasPermission(session.user.permissions, "stockAdjustCreate")}
        canApprove={hasPermission(session.user.permissions, "stockAdjustApprove")}
      />
    </PageShell>
  );
}
