import type { InvoicePaymentStatus, InvoiceType, PaymentDirection } from "@prisma/client";

export type PaymentReconciliationRow = {
  invoiceId: string;
  invoiceNumber: string;
  invoiceType: InvoiceType;
  partyName: string;
  grandTotal: string;
  invoicePaidAmount: string;
  recordedPaidAmount: string;
  difference: string;
  paymentStatus: InvoicePaymentStatus;
  paymentCount: number;
  expectedDirection: PaymentDirection;
};

export type RecentPaymentRow = {
  id: string;
  paidAt: string;
  partyName: string;
  invoiceNumber: string | null;
  direction: PaymentDirection;
  amount: string;
  method: string;
  reference: string | null;
};
