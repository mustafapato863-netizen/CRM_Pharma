import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getOrdersWorkspace } from "@/core/orders/get-orders-workspace";
import { OrdersWorkspace } from "@/core/orders/orders-workspace";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Commercial Orders", "Create purchase and sales orders and fulfill them through generic inventory documents.", { pathname: "/orders" });
}

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "stock")) return <Unauthorized />;
  const locale = (await getLocale()) as "en" | "ar";
  const workspace = await getOrdersWorkspace();
  return (
    <PageShell>
      <AppPageHeader title={locale === "ar" ? "أوامر الشراء والبيع" : "Commercial orders"} description={locale === "ar" ? "أنشئ طلبات عامة واربط تنفيذها بحركات المخزون." : "Create generic orders and link fulfillment to inventory movements."} />
      <OrdersWorkspace locale={locale} warehouses={workspace.warehouses} parties={workspace.parties} items={workspace.items} orders={workspace.orders} canPurchase={hasPermission(session.user.permissions, "stockInCreate")} canSell={hasPermission(session.user.permissions, "stockOutCreate")} />
    </PageShell>
  );
}
