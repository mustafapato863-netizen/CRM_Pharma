"use client";

import { useMemo, useState } from "react";
import { PaymentsOutlined, SyncProblemOutlined } from "@mui/icons-material";
import { Alert, Button, Chip, Divider, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { reconcileInvoicePaymentsAction } from "./payment-reconciliation-actions";
import type { PaymentReconciliationRow, RecentPaymentRow } from "./types";

type Props = { locale: "en" | "ar"; rows: PaymentReconciliationRow[]; recentPayments: RecentPaymentRow[]; canReconcile: boolean };

const copy = {
  en: {
    title: "Payment reconciliation",
    description: "Compare invoice balances with recorded payment events and surface legacy mismatches.",
    invoice: "Invoice",
    party: "Party",
    total: "Invoice total",
    invoicePaid: "Invoice paid",
    recorded: "Recorded payments",
    difference: "Difference",
    status: "Status",
    action: "Action",
    reconcile: "Reconcile",
    matched: "Matched",
    mismatch: "Needs review",
    noPayments: "No payment record",
    recent: "Recent payment events",
    date: "Date",
    direction: "Direction",
    amount: "Amount",
    method: "Method",
    reference: "Reference",
    success: "Invoice payment totals were reconciled.",
    empty: "No invoices or payments need review.",
  },
  ar: {
    title: "تسوية المدفوعات",
    description: "قارن أرصدة الفواتير بسجلات المدفوعات واكشف الفروقات القديمة للمراجعة.",
    invoice: "الفاتورة",
    party: "الطرف",
    total: "إجمالي الفاتورة",
    invoicePaid: "المدفوع بالفاتورة",
    recorded: "سجلات المدفوعات",
    difference: "الفرق",
    status: "الحالة",
    action: "الإجراء",
    reconcile: "تسوية",
    matched: "متطابق",
    mismatch: "يحتاج مراجعة",
    noPayments: "بدون سجل دفع",
    recent: "آخر عمليات الدفع",
    date: "التاريخ",
    direction: "الاتجاه",
    amount: "المبلغ",
    method: "الطريقة",
    reference: "المرجع",
    success: "تمت تسوية مدفوعات الفاتورة.",
    empty: "لا توجد فواتير أو مدفوعات تحتاج مراجعة.",
  },
} as const;

export function PaymentReconciliationWorkspace({ locale, rows, recentPayments, canReconcile }: Props) {
  const labels = copy[locale];
  const router = useRouter();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ severity: "success" | "error"; message: string } | null>(null);
  const formatter = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), [locale]);
  const flagged = rows.filter((row) => Math.abs(Number(row.difference)) > 0.005 || row.paymentCount === 0);

  async function reconcile(row: PaymentReconciliationRow) {
    setSavingId(row.invoiceId);
    setFeedback(null);
    const result = await reconcileInvoicePaymentsAction(row.invoiceId);
    setSavingId(null);
    if (!result.success) {
      setFeedback({ severity: "error", message: result.error });
      return;
    }
    setFeedback({ severity: "success", message: labels.success });
    router.refresh();
  }

  return (
    <Stack spacing={2.25}>
      {feedback ? <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert> : null}
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 2 }}><SyncProblemOutlined color="primary" /><Stack><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.title}</Typography><Typography variant="body2" color="text.secondary">{labels.description}</Typography></Stack></Stack>
        <Divider />
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.invoice}</TableCell><TableCell>{labels.party}</TableCell><TableCell>{labels.total}</TableCell><TableCell>{labels.invoicePaid}</TableCell><TableCell>{labels.recorded}</TableCell><TableCell>{labels.difference}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.action}</TableCell></TableRow></TableHead>
            <TableBody>
              {flagged.map((row) => <TableRow key={row.invoiceId} hover>
                <TableCell sx={{ fontWeight: 800 }}>{row.invoiceNumber}<Typography variant="caption" sx={{ display: "block" }} color="text.secondary">{row.invoiceType}</Typography></TableCell>
                <TableCell>{row.partyName}</TableCell>
                <TableCell>{formatter.format(Number(row.grandTotal))}</TableCell>
                <TableCell>{formatter.format(Number(row.invoicePaidAmount))}</TableCell>
                <TableCell>{formatter.format(Number(row.recordedPaidAmount))}</TableCell>
                <TableCell color={Math.abs(Number(row.difference)) > 0.005 ? "error" : "inherit"}>{formatter.format(Number(row.difference))}</TableCell>
                <TableCell><Chip size="small" color={row.paymentCount && Math.abs(Number(row.difference)) <= 0.005 ? "success" : "warning"} label={row.paymentCount ? (Math.abs(Number(row.difference)) <= 0.005 ? labels.matched : labels.mismatch) : labels.noPayments} /></TableCell>
                <TableCell>{row.paymentCount ? <Button size="small" onClick={() => reconcile(row)} disabled={!canReconcile || savingId === row.invoiceId}>{labels.reconcile}</Button> : "-"}</TableCell>
              </TableRow>)}
              {!flagged.length ? <TableRow><TableCell colSpan={8} align="center" sx={{ py: 5 }}>{labels.empty}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 2 }}><PaymentsOutlined color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.recent}</Typography></Stack>
        <Divider />
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.date}</TableCell><TableCell>{labels.party}</TableCell><TableCell>{labels.invoice}</TableCell><TableCell>{labels.direction}</TableCell><TableCell>{labels.amount}</TableCell><TableCell>{labels.method}</TableCell><TableCell>{labels.reference}</TableCell></TableRow></TableHead>
            <TableBody>
              {recentPayments.map((payment) => <TableRow key={payment.id}><TableCell>{new Date(payment.paidAt).toLocaleDateString(locale)}</TableCell><TableCell>{payment.partyName}</TableCell><TableCell>{payment.invoiceNumber ?? "-"}</TableCell><TableCell><Chip size="small" color={payment.direction === "IN" ? "success" : "warning"} label={payment.direction === "IN" ? "IN" : "OUT"} /></TableCell><TableCell>{formatter.format(Number(payment.amount))}</TableCell><TableCell>{payment.method}</TableCell><TableCell>{payment.reference ?? "-"}</TableCell></TableRow>)}
              {!recentPayments.length ? <TableRow><TableCell colSpan={7} align="center" sx={{ py: 5 }}>{labels.empty}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
