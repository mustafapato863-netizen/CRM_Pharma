import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { PartyType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getInventoryWorkspace } from "@/core/inventory";
import { OperationsWorkspace } from "@/core/inventory/components/operations-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Operations Workspace", "Generic receiving and delivery workflows for inventory operations.", { pathname: "/operations" });
}

export default async function OperationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "stock")) return <Unauthorized />;

  const { tenantId } = await requireTenantContext();
  const locale = (await getLocale()) as "en" | "ar";
  const [workspace, parties] = await Promise.all([
    getInventoryWorkspace(),
    prisma.party.findMany({
      where: { tenantId, isActive: true, type: { in: [PartyType.SUPPLIER, PartyType.CUSTOMER, PartyType.BOTH] } },
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
  ]);

  return (
    <PageShell>
      <AppPageHeader
        title={locale === "ar" ? "مساحة التشغيل" : "Operations Workspace"}
        description={locale === "ar" ? "استلام وتسليم المخزون العام مع تتبع الرصيد والتشغيلات." : "Generic receiving and delivery with tenant-safe stock balances and traceability."}
      />
      <OperationsWorkspace
        locale={locale}
        warehouses={workspace.warehouses}
        items={workspace.items}
        documents={workspace.documents}
        parties={parties}
        canReceive={hasPermission(session.user.permissions, "stockInCreate")}
        canDeliver={hasPermission(session.user.permissions, "stockOutCreate")}
        canTransfer={hasPermission(session.user.permissions, "stockTransferCreate")}
        canAdjust={hasPermission(session.user.permissions, "stockAdjustApprove")}
        canReturn={hasPermission(session.user.permissions, "returnsCreate")}
      />
    </PageShell>
  );
}
