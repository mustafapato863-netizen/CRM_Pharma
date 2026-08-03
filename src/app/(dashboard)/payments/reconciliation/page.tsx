import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { createPageMetadata } from "@/shared/config/metadata";
import { getPaymentReconciliationWorkspace, PaymentReconciliationWorkspace } from "@/features/payments/reconciliation";

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("Payment Reconciliation", "Review invoice payment events and reconcile recorded totals.", { pathname: "/payments/reconciliation" });
}

export default async function PaymentReconciliationPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "ledger")) return <Unauthorized />;
  const locale = (await getLocale()) as "en" | "ar";
  const workspace = await getPaymentReconciliationWorkspace();

  return (
    <PageShell>
      <AppPageHeader title={locale === "ar" ? "تسوية المدفوعات" : "Payment reconciliation"} description={locale === "ar" ? "راجع تطابق المدفوعات مع الفواتير وسجّل الفروقات التي تحتاج إلى معالجة." : "Review payment-to-invoice consistency and resolve mismatches safely."} />
      <PaymentReconciliationWorkspace locale={locale} rows={workspace.rows} recentPayments={workspace.recentPayments} canReconcile={hasPermission(session.user.permissions, "paymentsCreate")} />
    </PageShell>
  );
}
