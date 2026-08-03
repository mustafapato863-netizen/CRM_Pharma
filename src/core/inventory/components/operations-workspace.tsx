"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AddRounded,
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  DeleteOutlineRounded,
  Inventory2Outlined,
  ReceiptLongOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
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
import { createInventoryDocumentAction } from "../actions/inventory-document-actions";
import type {
  CreateInventoryDocumentInput,
  InventoryWorkspaceItem,
} from "../types";

type DocumentType = CreateInventoryDocumentInput["type"];

type WorkspaceProps = {
  locale: "en" | "ar";
  warehouses: Array<{ id: string; code: string; name: string }>;
  items: InventoryWorkspaceItem[];
  documents: Array<{
    id: string;
    documentNo: string;
    type: "RECEIPT" | "DELIVERY" | "TRANSFER" | "ADJUSTMENT" | "RETURN" | "PRODUCTION";
    status: "DRAFT" | "POSTED" | "CANCELLED";
    documentDate: string;
    warehouseName: string;
    partyName: string | null;
    lineCount: number;
  }>;
  parties: Array<{ id: string; code: string; name: string }>;
  canReceive: boolean;
  canDeliver: boolean;
  canTransfer: boolean;
  canAdjust: boolean;
  canReturn: boolean;
};

type DraftLine = {
  itemId: string;
  quantity: string;
  unit: string;
  unitCost: string;
  lotNumber: string;
  expiryDate: string;
  direction: "IN" | "OUT";
};

const copy = {
  en: {
    title: "Operations workspace",
    description: "Receive and deliver any material, product, or finished good without pharmacy-only fields.",
    receipt: "Receive stock",
    delivery: "Deliver stock",
    transfer: "Transfer stock",
    adjustment: "Adjust stock",
    return: "Process return",
    receiptHelp: "Add stock from a supplier or opening balance.",
    deliveryHelp: "Issue stock to a customer or operational destination.",
    warehouse: "Warehouse",
    party: "Party (optional)",
    noParty: "No party selected",
    date: "Document date",
    reference: "Reference",
    notes: "Notes",
    item: "Item",
    quantity: "Quantity",
    unit: "Unit",
    unitCost: "Unit cost",
    lot: "Lot / serial",
    expiry: "Expiry date",
    addLine: "Add item",
    remove: "Remove",
    post: "Post document",
    posting: "Posting...",
    noItems: "Create an item in the General Catalog first.",
    recent: "Recent documents",
    document: "Document",
    type: "Type",
    status: "Status",
    lines: "Lines",
    empty: "No operational documents have been posted yet.",
    balance: "Available",
    stockSnapshot: "Stock snapshot",
    receiptLabel: "Receipt",
    deliveryLabel: "Delivery",
    success: "Document posted successfully.",
    error: "Could not post the document.",
    close: "Close",
    targetWarehouse: "Target warehouse",
    returnDirection: "Return direction",
    fromCustomer: "From customer",
    toSupplier: "To supplier",
    sourceDocument: "Source document",
    noSourceDocument: "Choose the original receipt or delivery",
    movementDirection: "Movement",
  },
  ar: {
    sourceDocument: "المستند الأصلي",
    noSourceDocument: "اختر مستند الاستلام أو التسليم الأصلي",
    transfer: "تحويل بين المستودعات",
    adjustment: "تسوية المخزون",
    return: "تسجيل مرتجع",
    targetWarehouse: "المستودع المستهدف",
    returnDirection: "اتجاه المرتجع",
    fromCustomer: "من عميل",
    toSupplier: "إلى مورد",
    movementDirection: "اتجاه الحركة",
    title: "مساحة التشغيل",
    description: "استلم وسلّم أي خامة أو منتج أو منتج تام بدون حقول خاصة بالصيدليات.",
    receipt: "استلام مخزون",
    delivery: "تسليم مخزون",
    receiptHelp: "أضف مخزونًا من مورد أو كرصيد افتتاحي.",
    deliveryHelp: "اصرف المخزون لعميل أو جهة تشغيلية.",
    warehouse: "المستودع",
    party: "الطرف (اختياري)",
    noParty: "بدون طرف محدد",
    date: "تاريخ المستند",
    reference: "المرجع",
    notes: "ملاحظات",
    item: "الصنف",
    quantity: "الكمية",
    unit: "الوحدة",
    unitCost: "تكلفة الوحدة",
    lot: "التشغيلة / المسلسل",
    expiry: "تاريخ الصلاحية",
    addLine: "إضافة صنف",
    remove: "حذف",
    post: "ترحيل المستند",
    posting: "جاري الترحيل...",
    noItems: "أنشئ صنفًا من الكتالوج العام أولًا.",
    recent: "آخر المستندات",
    document: "المستند",
    type: "النوع",
    status: "الحالة",
    lines: "البنود",
    empty: "لا توجد مستندات تشغيلية مُرحّلة حتى الآن.",
    balance: "المتاح",
    stockSnapshot: "ملخص المخزون",
    receiptLabel: "استلام",
    deliveryLabel: "تسليم",
    success: "تم ترحيل المستند بنجاح.",
    error: "تعذر ترحيل المستند.",
    close: "إغلاق",
  },
} as const;

function emptyLine(): DraftLine {
  return { itemId: "", quantity: "1", unit: "", unitCost: "", lotNumber: "", expiryDate: "", direction: "IN" };
}

export function OperationsWorkspace({
  locale,
  warehouses,
  items,
  documents,
  parties,
  canReceive,
  canDeliver,
  canTransfer,
  canAdjust,
  canReturn,
}: WorkspaceProps) {
  const labels = copy[locale];
  const router = useRouter();
  const [type, setType] = useState<DocumentType>(
    canReceive ? "RECEIPT" : "DELIVERY",
  );
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [targetWarehouseId, setTargetWarehouseId] = useState(warehouses[1]?.id ?? "");
  const [partyId, setPartyId] = useState("");
  const [returnDirection, setReturnDirection] = useState<"FROM_CUSTOMER" | "TO_SUPPLIER">("FROM_CUSTOMER");
  const [sourceDocumentId, setSourceDocumentId] = useState("");
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([emptyLine()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ severity: "success" | "error"; message: string } | null>(null);

  const activeItems = useMemo(
    () => items.filter((item) => type === "RECEIPT" || (type === "RETURN" && returnDirection === "TO_SUPPLIER") ? item.isPurchasable : type === "DELIVERY" || type === "RETURN" ? item.isSellable : true),
    [items, returnDirection, type],
  );

  const returnSourceDocuments = useMemo(
    () => documents.filter((document) => document.type === (returnDirection === "FROM_CUSTOMER" ? "DELIVERY" : "RECEIPT")),
    [documents, returnDirection],
  );

  const updateLine = (index: number, patch: Partial<DraftLine>) => {
    setLines((current) => current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)));
  };

  const changeType = (nextType: DocumentType) => {
    if (
      (nextType === "RECEIPT" && !canReceive) ||
      (nextType === "DELIVERY" && !canDeliver) ||
      (nextType === "TRANSFER" && !canTransfer) ||
      (nextType === "ADJUSTMENT" && !canAdjust) ||
      (nextType === "RETURN" && !canReturn)
    ) return;
    setType(nextType);
    setSourceDocumentId("");
    setLines([emptyLine()]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    const payload: CreateInventoryDocumentInput = {
      type,
      warehouseId,
      targetWarehouseId: type === "TRANSFER" ? targetWarehouseId : undefined,
      partyId: partyId || undefined,
      sourceDocumentId: type === "RETURN" ? sourceDocumentId : undefined,
      returnDirection: type === "RETURN" ? returnDirection : undefined,
      documentDate,
      reference: reference || undefined,
      notes: notes || undefined,
      lines: lines.map((line) => ({
        itemId: line.itemId,
        quantity: Number(line.quantity),
        unit: line.unit || undefined,
        unitCost: line.unitCost ? Number(line.unitCost) : undefined,
        lotNumber: line.lotNumber || undefined,
        expiryDate: line.expiryDate || undefined,
        direction: type === "ADJUSTMENT" ? line.direction : undefined,
      })),
    };

    const result = await createInventoryDocumentAction(payload);
    setIsSubmitting(false);
    if (!result.success) {
      setFeedback({ severity: "error", message: result.error });
      return;
    }

    setFeedback({ severity: "success", message: `${labels.success} ${result.data.documentNo}` });
    setPartyId("");
    setSourceDocumentId("");
    setReference("");
    setNotes("");
    setLines([emptyLine()]);
    router.refresh();
  };

  return (
    <Stack spacing={2.25}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.25} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button
          fullWidth
          variant={type === "RECEIPT" ? "contained" : "outlined"}
          disabled={!canReceive}
          startIcon={<ArrowDownwardRounded />}
          onClick={() => changeType("RECEIPT")}
          sx={{ justifyContent: "flex-start", py: 1.5 }}
        >
          <Box sx={{ textAlign: "start" }}>
            <Typography component="span" sx={{ display: "block", fontWeight: 800 }}>{labels.receipt}</Typography>
            <Typography component="span" variant="caption" sx={{ display: "block", opacity: 0.8 }}>{labels.receiptHelp}</Typography>
          </Box>
        </Button>
        <Button
          fullWidth
          variant={type === "DELIVERY" ? "contained" : "outlined"}
          disabled={!canDeliver}
          startIcon={<ArrowUpwardRounded />}
          onClick={() => changeType("DELIVERY")}
          sx={{ justifyContent: "flex-start", py: 1.5 }}
        >
          <Box sx={{ textAlign: "start" }}>
            <Typography component="span" sx={{ display: "block", fontWeight: 800 }}>{labels.delivery}</Typography>
            <Typography component="span" variant="caption" sx={{ display: "block", opacity: 0.8 }}>{labels.deliveryHelp}</Typography>
          </Box>
        </Button>
        <Button
          fullWidth
          variant={type === "TRANSFER" ? "contained" : "outlined"}
          disabled={!canTransfer}
          startIcon={<ArrowUpwardRounded />}
          onClick={() => changeType("TRANSFER")}
          sx={{ justifyContent: "flex-start", py: 1.5, flex: { md: "1 1 22%" } }}
        >
          <Typography component="span" sx={{ fontWeight: 800 }}>{labels.transfer}</Typography>
        </Button>
        <Button
          fullWidth
          variant={type === "ADJUSTMENT" ? "contained" : "outlined"}
          disabled={!canAdjust}
          startIcon={<Inventory2Outlined />}
          onClick={() => changeType("ADJUSTMENT")}
          sx={{ justifyContent: "flex-start", py: 1.5, flex: { md: "1 1 22%" } }}
        >
          <Typography component="span" sx={{ fontWeight: 800 }}>{labels.adjustment}</Typography>
        </Button>
        <Button
          fullWidth
          variant={type === "RETURN" ? "contained" : "outlined"}
          disabled={!canReturn}
          startIcon={<ReceiptLongOutlined />}
          onClick={() => changeType("RETURN")}
          sx={{ justifyContent: "flex-start", py: 1.5, flex: { md: "1 1 22%" } }}
        >
          <Typography component="span" sx={{ fontWeight: 800 }}>{labels.return}</Typography>
        </Button>
      </Stack>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper component="form" onSubmit={handleSubmit} variant="outlined" sx={{ p: { xs: 1.5, md: 2.25 } }}>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.25}>
                <TextField select fullWidth required label={labels.warehouse} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>
                  {warehouses.map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}
                </TextField>
                <TextField select fullWidth label={labels.party} value={partyId} onChange={(event) => setPartyId(event.target.value)}>
                  <MenuItem value="">{labels.noParty}</MenuItem>
                  {parties.map((party) => <MenuItem key={party.id} value={party.id}>{party.name} ({party.code})</MenuItem>)}
                </TextField>
                <TextField fullWidth type="date" label={labels.date} value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              </Stack>
              {type === "TRANSFER" ? (
                <TextField select fullWidth required label={labels.targetWarehouse} value={targetWarehouseId} onChange={(event) => setTargetWarehouseId(event.target.value)}>
                  {warehouses.filter((warehouse) => warehouse.id !== warehouseId).map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}
                </TextField>
              ) : null}
              {type === "RETURN" ? (
                <Stack spacing={1.25}>
                  <TextField select fullWidth label={labels.returnDirection} value={returnDirection} onChange={(event) => { setReturnDirection(event.target.value as "FROM_CUSTOMER" | "TO_SUPPLIER"); setSourceDocumentId(""); }}>
                    <MenuItem value="FROM_CUSTOMER">{labels.fromCustomer}</MenuItem>
                    <MenuItem value="TO_SUPPLIER">{labels.toSupplier}</MenuItem>
                  </TextField>
                  <TextField select fullWidth required label={labels.sourceDocument} value={sourceDocumentId} onChange={(event) => setSourceDocumentId(event.target.value)} helperText={labels.noSourceDocument}>
                    <MenuItem value="">{labels.noSourceDocument}</MenuItem>
                    {returnSourceDocuments.map((document) => <MenuItem key={document.id} value={document.id}>{document.documentNo} · {document.warehouseName}</MenuItem>)}
                  </TextField>
                </Stack>
              ) : null}
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.25}>
                <TextField fullWidth label={labels.reference} value={reference} onChange={(event) => setReference(event.target.value)} />
                <TextField fullWidth required={type === "ADJUSTMENT"} label={labels.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
              </Stack>
              <Divider />
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 850 }}>{type === "RECEIPT" ? labels.receipt : type === "DELIVERY" ? labels.delivery : type === "TRANSFER" ? labels.transfer : type === "ADJUSTMENT" ? labels.adjustment : labels.return}</Typography>
                <Button size="small" startIcon={<AddRounded />} onClick={() => setLines((current) => [...current, emptyLine()])}>{labels.addLine}</Button>
              </Stack>
              {!activeItems.length ? <Alert severity="info">{labels.noItems}</Alert> : null}
              {lines.map((line, index) => {
                const selectedItem = items.find((item) => item.id === line.itemId);
                const available = selectedItem && warehouseId ? selectedItem.balances[warehouseId] ?? "0" : "-";
                return (
                  <Card key={`${index}-${line.itemId}`} variant="outlined" sx={{ borderRadius: 2.5 }}>
                    <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                      <Grid container spacing={1.25} sx={{ alignItems: "center" }}>
                        <Grid size={{ xs: 12, md: 4 }}>
                          <TextField select fullWidth size="small" required label={labels.item} value={line.itemId} onChange={(event) => updateLine(index, { itemId: event.target.value })}>
                            {activeItems.map((item) => <MenuItem key={item.id} value={item.id}>{item.name} ({item.code})</MenuItem>)}
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 6, md: 1.5 }}>
                          <TextField fullWidth size="small" required type="number" label={labels.quantity} value={line.quantity} onChange={(event) => updateLine(index, { quantity: event.target.value })} slotProps={{ htmlInput: { min: 0.001, step: "any" } }} />
                        </Grid>
                        <Grid size={{ xs: 6, md: 1.5 }}>
                          <TextField fullWidth size="small" label={labels.unit} value={line.unit || selectedItem?.unit || ""} onChange={(event) => updateLine(index, { unit: event.target.value })} />
                        </Grid>
                        <Grid size={{ xs: 6, md: 1.5 }}>
                          <TextField fullWidth size="small" type="number" label={labels.unitCost} value={line.unitCost} onChange={(event) => updateLine(index, { unitCost: event.target.value })} slotProps={{ htmlInput: { min: 0, step: "any" } }} />
                        </Grid>
                        <Grid size={{ xs: 6, md: 2 }}>
                          <TextField fullWidth size="small" label={labels.lot} value={line.lotNumber} onChange={(event) => updateLine(index, { lotNumber: event.target.value })} />
                        </Grid>
                        {type === "ADJUSTMENT" ? (
                          <Grid size={{ xs: 6, md: 1.5 }}>
                            <TextField select fullWidth size="small" label={labels.movementDirection} value={line.direction} onChange={(event) => updateLine(index, { direction: event.target.value as "IN" | "OUT" })}>
                              <MenuItem value="IN">IN</MenuItem>
                              <MenuItem value="OUT">OUT</MenuItem>
                            </TextField>
                          </Grid>
                        ) : null}
                        <Grid size={{ xs: 10, md: 1.25 }}>
                          <TextField fullWidth size="small" type="date" label={labels.expiry} value={line.expiryDate} onChange={(event) => updateLine(index, { expiryDate: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
                        </Grid>
                        <Grid size={{ xs: 2, md: 0.25 }} sx={{ display: "flex", justifyContent: "flex-end" }}>
                          <IconButton aria-label={labels.remove} color="error" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}><DeleteOutlineRounded /></IconButton>
                        </Grid>
                        <Grid size={12}>
                          <Typography variant="caption" color="text.secondary">{labels.balance}: {available}</Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                );
              })}
              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button type="submit" variant="contained" disabled={isSubmitting || !warehouseId || !activeItems.length || (type === "RETURN" && !sourceDocumentId)} startIcon={type === "RECEIPT" ? <ArrowDownwardRounded /> : <ArrowUpwardRounded />}>
                  {isSubmitting ? labels.posting : labels.post}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper variant="outlined" sx={{ p: 2, height: "100%" }}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><Inventory2Outlined color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.stockSnapshot}</Typography></Stack>
              {items.slice(0, 8).map((item) => <Stack key={item.id} direction="row" spacing={1} sx={{ justifyContent: "space-between" }}><Typography variant="body2" noWrap>{item.name}</Typography><Chip size="small" label={warehouseId ? item.balances[warehouseId] ?? "0" : "0"} /></Stack>)}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", p: 2 }}><ReceiptLongOutlined color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.recent}</Typography></Stack>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.document}</TableCell><TableCell>{labels.type}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.warehouse}</TableCell><TableCell>{labels.party}</TableCell><TableCell>{labels.lines}</TableCell></TableRow></TableHead>
            <TableBody>
              {documents.map((document) => <TableRow key={document.id} hover><TableCell sx={{ fontWeight: 800 }}>{document.documentNo}</TableCell><TableCell>{document.type === "RECEIPT" ? labels.receiptLabel : document.type === "DELIVERY" ? labels.deliveryLabel : document.type}</TableCell><TableCell><Chip size="small" color={document.status === "POSTED" ? "success" : document.status === "CANCELLED" ? "error" : "default"} label={document.status} /></TableCell><TableCell>{document.warehouseName}</TableCell><TableCell>{document.partyName ?? "-"}</TableCell><TableCell>{document.lineCount}</TableCell></TableRow>)}
              {!documents.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>{labels.empty}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        {feedback ? <Alert onClose={() => setFeedback(null)} severity={feedback.severity} variant="filled" sx={{ width: "100%" }}>{feedback.message}</Alert> : undefined}
      </Snackbar>
    </Stack>
  );
}
