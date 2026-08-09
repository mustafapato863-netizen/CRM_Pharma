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
import { ControlGrid } from "@/shared/ui/control-grid";
import { WorkflowActionBar } from "@/shared/ui/workflow-action-bar";
import { WorkflowModeSelector } from "@/shared/ui/workflow-mode-selector";
import { WorkflowNotice } from "@/shared/ui/workflow-notice";
import { WorkspaceSurface } from "@/shared/ui/workspace-surface";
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

  const modeOptions = [
    {
      value: "RECEIPT" as const,
      label: labels.receipt,
      description: labels.receiptHelp,
      icon: <ArrowDownwardRounded fontSize="small" />,
      disabled: !canReceive,
    },
    {
      value: "DELIVERY" as const,
      label: labels.delivery,
      description: labels.deliveryHelp,
      icon: <ArrowUpwardRounded fontSize="small" />,
      disabled: !canDeliver,
    },
    {
      value: "TRANSFER" as const,
      label: labels.transfer,
      icon: <ArrowUpwardRounded fontSize="small" />,
      disabled: !canTransfer,
    },
    {
      value: "ADJUSTMENT" as const,
      label: labels.adjustment,
      icon: <Inventory2Outlined fontSize="small" />,
      disabled: !canAdjust,
    },
    {
      value: "RETURN" as const,
      label: labels.return,
      icon: <ReceiptLongOutlined fontSize="small" />,
      disabled: !canReturn,
    },
  ];
  const activeModeLabel =
    type === "RECEIPT"
      ? labels.receipt
      : type === "DELIVERY"
        ? labels.delivery
        : type === "TRANSFER"
          ? labels.transfer
          : type === "ADJUSTMENT"
            ? labels.adjustment
            : labels.return;

  return (
    <Stack spacing={2.25}>
      <WorkflowModeSelector
        value={type}
        options={modeOptions}
        onChange={changeType}
        ariaLabel={labels.title}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <WorkspaceSurface title={activeModeLabel} description={labels.description}>
          <Box component="form" onSubmit={handleSubmit} sx={{ p: { xs: 1.75, md: 2.25 } }}>
            <Stack spacing={2}>
              <ControlGrid columns={{ xs: 1, sm: 2, lg: 3 }}>
                <TextField select fullWidth required label={labels.warehouse} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>
                  {warehouses.map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}
                </TextField>
                <TextField select fullWidth label={labels.party} value={partyId} onChange={(event) => setPartyId(event.target.value)}>
                  <MenuItem value="">{labels.noParty}</MenuItem>
                  {parties.map((party) => <MenuItem key={party.id} value={party.id}>{party.name} ({party.code})</MenuItem>)}
                </TextField>
                <TextField fullWidth type="date" label={labels.date} value={documentDate} onChange={(event) => setDocumentDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              </ControlGrid>
              {type === "TRANSFER" ? (
                <TextField select fullWidth required label={labels.targetWarehouse} value={targetWarehouseId} onChange={(event) => setTargetWarehouseId(event.target.value)}>
                  {warehouses.filter((warehouse) => warehouse.id !== warehouseId).map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}
                </TextField>
              ) : null}
              {type === "RETURN" ? (
                <ControlGrid columns={{ xs: 1, md: 2 }}>
                  <TextField select fullWidth label={labels.returnDirection} value={returnDirection} onChange={(event) => { setReturnDirection(event.target.value as "FROM_CUSTOMER" | "TO_SUPPLIER"); setSourceDocumentId(""); }}>
                    <MenuItem value="FROM_CUSTOMER">{labels.fromCustomer}</MenuItem>
                    <MenuItem value="TO_SUPPLIER">{labels.toSupplier}</MenuItem>
                  </TextField>
                  <TextField select fullWidth required label={labels.sourceDocument} value={sourceDocumentId} onChange={(event) => setSourceDocumentId(event.target.value)} helperText={labels.noSourceDocument}>
                    <MenuItem value="">{labels.noSourceDocument}</MenuItem>
                    {returnSourceDocuments.map((document) => <MenuItem key={document.id} value={document.id}>{document.documentNo} · {document.warehouseName}</MenuItem>)}
                  </TextField>
                </ControlGrid>
              ) : null}
              <ControlGrid columns={{ xs: 1, md: 2 }}>
                <TextField fullWidth label={labels.reference} value={reference} onChange={(event) => setReference(event.target.value)} />
                <TextField fullWidth required={type === "ADJUSTMENT"} label={labels.notes} value={notes} onChange={(event) => setNotes(event.target.value)} />
              </ControlGrid>
              <Divider />
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="h6" sx={{ fontWeight: 850 }}>{activeModeLabel}</Typography>
                <Button size="small" startIcon={<AddRounded />} onClick={() => setLines((current) => [...current, emptyLine()])}>{labels.addLine}</Button>
              </Stack>
              {!activeItems.length ? (
                <WorkflowNotice title={labels.noItems}>{labels.description}</WorkflowNotice>
              ) : null}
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
              <WorkflowActionBar
                summary={
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
                    {lines.length} {labels.lines}
                  </Typography>
                }
                actions={
                  <Button type="submit" variant="contained" disabled={isSubmitting || !warehouseId || !activeItems.length || (type === "RETURN" && !sourceDocumentId)} startIcon={type === "RECEIPT" ? <ArrowDownwardRounded /> : <ArrowUpwardRounded />}>
                    {isSubmitting ? labels.posting : labels.post}
                  </Button>
                }
              />
            </Stack>
          </Box>
          </WorkspaceSurface>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <WorkspaceSurface title={labels.stockSnapshot} contentPadding>
            <Stack spacing={1.5}>
              {items.slice(0, 8).map((item) => <Stack key={item.id} direction="row" spacing={1} sx={{ justifyContent: "space-between" }}><Typography variant="body2" noWrap>{item.name}</Typography><Chip size="small" label={warehouseId ? item.balances[warehouseId] ?? "0" : "0"} /></Stack>)}
            </Stack>
          </WorkspaceSurface>
        </Grid>
      </Grid>

      <WorkspaceSurface title={labels.recent}>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.document}</TableCell><TableCell>{labels.type}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.warehouse}</TableCell><TableCell>{labels.party}</TableCell><TableCell>{labels.lines}</TableCell></TableRow></TableHead>
            <TableBody>
              {documents.map((document) => <TableRow key={document.id} hover><TableCell sx={{ fontWeight: 800 }}>{document.documentNo}</TableCell><TableCell>{document.type === "RECEIPT" ? labels.receiptLabel : document.type === "DELIVERY" ? labels.deliveryLabel : document.type}</TableCell><TableCell><Chip size="small" color={document.status === "POSTED" ? "success" : document.status === "CANCELLED" ? "error" : "default"} label={document.status} /></TableCell><TableCell>{document.warehouseName}</TableCell><TableCell>{document.partyName ?? "-"}</TableCell><TableCell>{document.lineCount}</TableCell></TableRow>)}
              {!documents.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>{labels.empty}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </WorkspaceSurface>

      <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        {feedback ? <Alert onClose={() => setFeedback(null)} severity={feedback.severity} variant="filled" sx={{ width: "100%" }}>{feedback.message}</Alert> : undefined}
      </Snackbar>
    </Stack>
  );
}
