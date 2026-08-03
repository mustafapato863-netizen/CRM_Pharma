import "server-only";

import { InvoiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type { PaymentReconciliationRow, RecentPaymentRow } from "./types";

export async function getPaymentReconciliationWorkspace() {
  const { tenantId } = await requireTenantContext();
  const [invoices, payments] = await Promise.all([
    prisma.invoice.findMany({
      where: { tenantId, type: { in: [InvoiceType.SALES, InvoiceType.PURCHASE] } },
      include: {
        party: { select: { name: true } },
        payments: { select: { amount: true, direction: true } },
      },
      orderBy: { invoiceDate: "desc" },
      take: 250,
    }),
    prisma.paymentRecord.findMany({
      where: { tenantId },
      include: { party: { select: { name: true } }, invoice: { select: { invoiceNumber: true } } },
      orderBy: { paidAt: "desc" },
      take: 50,
    }),
  ]);

  const rows: PaymentReconciliationRow[] = invoices.map((invoice) => {
    const expectedDirection = invoice.type === InvoiceType.SALES ? "IN" : "OUT";
    const matchingPayments = invoice.payments.filter((payment) => payment.direction === expectedDirection);
    const recordedPaidAmount = matchingPayments
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    const invoicePaidAmount = Number(invoice.paidAmount);
    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceType: invoice.type,
      partyName: invoice.party.name,
      grandTotal: invoice.grandTotal.toString(),
      invoicePaidAmount: invoice.paidAmount.toString(),
      recordedPaidAmount: String(recordedPaidAmount),
      difference: String(invoicePaidAmount - recordedPaidAmount),
      paymentStatus: invoice.paymentStatus,
      paymentCount: matchingPayments.length,
      expectedDirection,
    };
  });

  const recentPayments: RecentPaymentRow[] = payments.map((payment) => ({
    id: payment.id,
    paidAt: payment.paidAt.toISOString(),
    partyName: payment.party?.name ?? "-",
    invoiceNumber: payment.invoice?.invoiceNumber ?? null,
    direction: payment.direction,
    amount: payment.amount.toString(),
    method: payment.method,
    reference: payment.reference,
  }));

  return { rows, recentPayments };
}
