"use client";

import { useMemo, useState } from "react";
import type { InventoryCountStatus } from "@prisma/client";
import {
  AddTaskOutlined,
  CheckCircleOutlined,
  FactCheckOutlined,
  SendOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useRouter } from "next/navigation";
import {
  approveStockCountAction,
  createStockCountAction,
  submitStockCountAction,
} from "./stock-count-actions";
import type {
  CreateStockCountInput,
  StockCountWorkspaceItem,
  StockCountWorkspaceRow,
} from "./types";

type Props = {
  locale: "en" | "ar";
  warehouses: Array<{ id: string; code: string; name: string }>;
  itemsByWarehouse: Record<string, StockCountWorkspaceItem[]>;
  counts: StockCountWorkspaceRow[];
  canCreate: boolean;
  canApprove: boolean;
};

type CountDraftRow = {
  key: string;
  itemId: string;
  itemName: string;
  itemCode: string;
  trackingMode: StockCountWorkspaceItem["trackingMode"];
  unit: string | null;
  lotNumber: string;
  expiryDate: string | null;
  expectedQty: string;
};

const copy = {
  en: {
    title: "Physical stock counts",
    description: "Capture the real quantity, submit it for review, and apply approved variances safely.",
    newCount: "Start a stock count",
    warehouse: "Warehouse",
    date: "Count date",
    notes: "Count notes",
    item: "Item",
    expected: "System quantity",
    counted: "Counted quantity",
    unit: "Unit",
    lot: "Lot / serial",
    expiry: "Expiry",
    include: "Include",
    create: "Save draft count",
    saving: "Saving...",
    noItems: "No inventory items are available for this warehouse.",
    recent: "Recent counts",
    countNo: "Count number",
    status: "Status",
    variance: "Variance",
    lines: "Lines",
    submit: "Submit for approval",
    approve: "Approve and post",
    submitted: "Submitted",
    approved: "Approved",
    draft: "Draft",
    cancelled: "Cancelled",
    success: "Stock count updated successfully.",
    error: "Unable to update stock count.",
    selectItems: "Select the items to count. The system quantity is only a reference; the final adjustment uses the quantity entered here.",
  },
  ar: {
    lot: "التشغيلة / المسلسل",
    expiry: "الصلاحية",
    title: "الجرد الفعلي",
    description: "سجّل الكمية الفعلية، أرسلها للمراجعة، ثم طبّق الفروقات المعتمدة بأمان.",
    newCount: "بدء جرد جديد",
    warehouse: "المستودع",
    date: "تاريخ الجرد",
    notes: "ملاحظات الجرد",
    item: "الصنف",
    expected: "كمية النظام",
    counted: "الكمية الفعلية",
    unit: "الوحدة",
    include: "إضافة",
    create: "حفظ مسودة الجرد",
    saving: "جارٍ الحفظ...",
    noItems: "لا توجد أصناف مخزنية متاحة في هذا المستودع.",
    recent: "عمليات الجرد الأخيرة",
    countNo: "رقم الجرد",
    status: "الحالة",
    variance: "الفرق",
    lines: "البنود",
    submit: "إرسال للاعتماد",
    approve: "اعتماد وترحيل",
    submitted: "مرسل للمراجعة",
    approved: "معتمد",
    draft: "مسودة",
    cancelled: "ملغى",
    success: "تم تحديث الجرد بنجاح.",
    error: "تعذر تحديث الجرد.",
    selectItems: "اختر الأصناف المطلوب جردها. كمية النظام مرجعية فقط، وسيتم اعتماد الفرق بناءً على الكمية الفعلية المدخلة.",
  },
} as const;

function statusLabel(status: InventoryCountStatus, labels: { submitted: string; approved: string; cancelled: string; draft: string }) {
  return status === "SUBMITTED" ? labels.submitted : status === "APPROVED" ? labels.approved : status === "CANCELLED" ? labels.cancelled : labels.draft;
}

export function StockCountsWorkspace({ locale, warehouses, itemsByWarehouse, counts, canCreate, canApprove }: Props) {
  const labels = copy[locale];
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [countDate, setCountDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const [countedByRow, setCountedByRow] = useState<Record<string, string>>({});
  const [lotByRow, setLotByRow] = useState<Record<string, string>>({});
  const [expiryByRow, setExpiryByRow] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ severity: "success" | "error"; message: string } | null>(null);

  const items = useMemo(() => itemsByWarehouse[warehouseId] ?? [], [itemsByWarehouse, warehouseId]);
  const rows = useMemo<CountDraftRow[]>(() => items.flatMap((item) => {
    const lots = item.lots.length ? item.lots : [{ lotNumber: "", expectedQty: item.expectedQty, expiryDate: null }];
    return lots.map((lot) => ({ key: `${item.id}:${lot.lotNumber || "new"}`, itemId: item.id, itemName: item.name, itemCode: item.code, trackingMode: item.trackingMode, unit: item.unit, lotNumber: lot.lotNumber, expiryDate: lot.expiryDate, expectedQty: lot.expectedQty }));
  }), [items]);
  const selectedRows = useMemo(() => rows.filter((row) => selectedRowKeys.includes(row.key)), [rows, selectedRowKeys]);

  function selectWarehouse(nextWarehouseId: string) {
    const nextItems = itemsByWarehouse[nextWarehouseId] ?? [];
    const nextRows = nextItems.flatMap((item) => (item.lots.length ? item.lots : [{ lotNumber: "", expectedQty: item.expectedQty, expiryDate: null }]).map((lot) => ({ key: `${item.id}:${lot.lotNumber || "new"}`, itemId: item.id, lotNumber: lot.lotNumber, expiryDate: lot.expiryDate, expectedQty: lot.expectedQty })));
    setWarehouseId(nextWarehouseId);
    setSelectedRowKeys(nextRows.slice(0, 20).map((row) => row.key));
    setCountedByRow(Object.fromEntries(nextRows.map((row) => [row.key, row.expectedQty])));
    setLotByRow(Object.fromEntries(nextRows.filter((row) => row.lotNumber).map((row) => [row.key, row.lotNumber])));
    setExpiryByRow(Object.fromEntries(nextRows.filter((row) => row.expiryDate).map((row) => [row.key, row.expiryDate!.slice(0, 10)])));
  }

  function toggleRow(row: CountDraftRow) {
    setSelectedRowKeys((current) => current.includes(row.key) ? current.filter((key) => key !== row.key) : [...current, row.key]);
    setCountedByRow((current) => ({ ...current, [row.key]: current[row.key] ?? row.expectedQty }));
  }

  async function createDraft() {
    const input: CreateStockCountInput = {
      warehouseId,
      countDate,
      notes,
      lines: selectedRows.map((row) => ({ itemId: row.itemId, countedQty: Number(countedByRow[row.key] ?? 0), lotNumber: lotByRow[row.key] || row.lotNumber || undefined, expiryDate: expiryByRow[row.key] || row.expiryDate || undefined })),
    };
    setSaving(true);
    setFeedback(null);
    const result = await createStockCountAction(input);
    setSaving(false);
    if (!result.success) {
      setFeedback({ severity: "error", message: result.error });
      return;
    }
    setFeedback({ severity: "success", message: `${labels.success} ${result.data.countNo}` });
    setNotes("");
    router.refresh();
  }

  async function updateCount(id: string, action: "submit" | "approve") {
    setSavingId(id);
    setFeedback(null);
    const result = action === "submit" ? await submitStockCountAction(id) : await approveStockCountAction(id);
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
      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 1.5, md: 2.5 }, "&:last-child": { pb: { xs: 1.5, md: 2.5 } } }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <FactCheckOutlined color="primary" />
              <BoxHeading title={labels.newCount} description={labels.selectItems} />
            </Stack>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField select fullWidth label={labels.warehouse} value={warehouseId} onChange={(event) => selectWarehouse(event.target.value)}>
                  {warehouses.map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField fullWidth type="date" label={labels.date} value={countDate} onChange={(event) => setCountDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <TextField fullWidth label={labels.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
              </Grid>
            </Grid>
            {!items.length ? <Alert severity="info">{labels.noItems}</Alert> : null}
            <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 420 }}>
              <Table stickyHeader size="small">
                <TableHead><TableRow><TableCell>{labels.include}</TableCell><TableCell>{labels.item}</TableCell><TableCell>{labels.lot}</TableCell><TableCell>{labels.expected}</TableCell><TableCell>{labels.counted}</TableCell><TableCell>{labels.unit}</TableCell></TableRow></TableHead>
                <TableBody>
                  {rows.map((row) => <TableRow key={row.key} hover>
                    <TableCell padding="checkbox"><Checkbox checked={selectedRowKeys.includes(row.key)} onChange={() => toggleRow(row)} disabled={!canCreate} /></TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700 }}>{row.itemName}</Typography><Typography variant="caption" color="text.secondary">{row.itemCode}</Typography></TableCell>
                    <TableCell sx={{ minWidth: 180 }}>
                      {row.trackingMode !== "NONE" && !row.lotNumber ? <TextField size="small" fullWidth required label={labels.lot} value={lotByRow[row.key] ?? ""} onChange={(event) => setLotByRow((current) => ({ ...current, [row.key]: event.target.value }))} disabled={!canCreate || !selectedRowKeys.includes(row.key)} /> : <Typography variant="body2">{row.lotNumber || "-"}</Typography>}
                      {row.trackingMode === "EXPIRY" && !row.expiryDate ? <TextField size="small" fullWidth required type="date" label={labels.expiry} value={expiryByRow[row.key] ?? ""} onChange={(event) => setExpiryByRow((current) => ({ ...current, [row.key]: event.target.value }))} disabled={!canCreate || !selectedRowKeys.includes(row.key)} slotProps={{ inputLabel: { shrink: true } }} sx={{ mt: 0.75 }} /> : row.expiryDate ? <Typography variant="caption" sx={{ display: "block" }} color="text.secondary">{new Date(row.expiryDate).toLocaleDateString(locale)}</Typography> : null}
                    </TableCell>
                    <TableCell>{row.expectedQty}</TableCell>
                    <TableCell sx={{ minWidth: 140 }}><TextField size="small" fullWidth type="number" value={countedByRow[row.key] ?? row.expectedQty} onChange={(event) => setCountedByRow((current) => ({ ...current, [row.key]: event.target.value }))} disabled={!canCreate || !selectedRowKeys.includes(row.key)} slotProps={{ htmlInput: { min: 0, step: "any" } }} /></TableCell>
                    <TableCell>{row.unit ?? "-"}</TableCell>
                  </TableRow>)}
                  {!rows.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>{labels.noItems}</TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </TableContainer>
            <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
              <Button variant="contained" startIcon={<AddTaskOutlined />} onClick={createDraft} disabled={!canCreate || saving || !warehouseId || !selectedRows.length}>{saving ? labels.saving : labels.create}</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 2 }}><FactCheckOutlined color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.recent}</Typography></Stack>
        <Divider />
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.countNo}</TableCell><TableCell>{labels.warehouse}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.lines}</TableCell><TableCell>{labels.variance}</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>
              {counts.map((count) => <TableRow key={count.id} hover>
                <TableCell sx={{ fontWeight: 800 }}>{count.countNo}</TableCell>
                <TableCell>{count.warehouseName}</TableCell>
                <TableCell><Chip size="small" color={count.status === "APPROVED" ? "success" : count.status === "SUBMITTED" ? "warning" : "default"} label={statusLabel(count.status, labels)} /></TableCell>
                <TableCell>{count.lineCount}</TableCell>
                <TableCell color={Number(count.varianceTotal) > 0 ? "warning" : "inherit"}>{count.varianceTotal}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                    {count.status === "DRAFT" ? <Button size="small" startIcon={<SendOutlined />} onClick={() => updateCount(count.id, "submit")} disabled={!canCreate || savingId === count.id}>{labels.submit}</Button> : null}
                    {count.status === "SUBMITTED" ? <Button size="small" variant="contained" startIcon={<CheckCircleOutlined />} onClick={() => updateCount(count.id, "approve")} disabled={!canApprove || savingId === count.id}>{labels.approve}</Button> : null}
                  </Stack>
                </TableCell>
              </TableRow>)}
              {!counts.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>{labels.noItems}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}

function BoxHeading({ title, description }: { title: string; description: string }) {
  return <Stack spacing={0.25}><Typography variant="h6" sx={{ fontWeight: 850 }}>{title}</Typography><Typography variant="body2" color="text.secondary">{description}</Typography></Stack>;
}
