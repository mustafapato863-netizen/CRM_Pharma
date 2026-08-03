"use server";

import { InvoicePaymentStatus, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";

export async function reconcileInvoicePaymentsAction(invoiceId: string) {
  const { tenantId } = await requireTenantPermission("paymentsCreate");
  try {
    const result = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, tenantId },
        select: { id: true, type: true, grandTotal: true, payments: { select: { amount: true, direction: true } } },
      });
      if (!invoice) throw new Error("Invoice not found.");
      const expectedDirection = invoice.type === "SALES" ? "IN" : "OUT";
      const matchingPayments = invoice.payments.filter((payment) => payment.direction === expectedDirection);
      if (!matchingPayments.length) throw new Error("This invoice has no matching payment records to reconcile.");

      const paidAmount = matchingPayments.reduce((sum, payment) => sum.plus(payment.amount), new Prisma.Decimal(0));
      const remainingAmount = new Prisma.Decimal(invoice.grandTotal).minus(paidAmount);
      const paymentStatus = remainingAmount.lte(0)
        ? InvoicePaymentStatus.PAID
        : paidAmount.gt(0)
          ? InvoicePaymentStatus.PARTIAL
          : InvoicePaymentStatus.UNPAID;
      await tx.invoice.update({ where: { id: invoice.id }, data: { paidAmount, remainingAmount, paymentStatus } });
      return { paidAmount: paidAmount.toString(), remainingAmount: remainingAmount.toString() };
    });

    revalidatePath("/payments");
    revalidatePath("/payments/reconciliation");
    revalidatePath("/ledger");
    revalidatePath("/reports");
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to reconcile invoice payments." } as const;
  }
}
