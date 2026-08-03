"use client";

import { useMemo, useState } from "react";
import type { CommercialOrderStatus, CommercialOrderType, PartyType } from "@prisma/client";
import { AddRounded, AddShoppingCartOutlined, CheckCircleOutlined, DeleteOutlineRounded, LocalShippingOutlined, ShoppingCartOutlined } from "@mui/icons-material";
import { Alert, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { createCommercialOrderAction, fulfillCommercialOrderAction } from "./order-actions";
import type { CommercialOrderWorkspaceItem, CommercialOrderWorkspaceRow, CreateCommercialOrderInput } from "./types";

type Props = {
  locale: "en" | "ar";
  warehouses: Array<{ id: string; code: string; name: string }>;
  parties: Array<{ id: string; code: string; name: string; type: PartyType }>;
  items: CommercialOrderWorkspaceItem[];
  orders: CommercialOrderWorkspaceRow[];
  canPurchase: boolean;
  canSell: boolean;
};

type DraftOrderLine = { itemId: string; quantity: string; unitPrice: string };

function emptyOrderLine(): DraftOrderLine {
  return { itemId: "", quantity: "1", unitPrice: "" };
}

const copy = {
  en: {
    title: "Commercial orders",
    description: "Create a purchase or sales order, then fulfill it through a traceable receipt or delivery.",
    create: "Create order",
    purchase: "Purchase order",
    sales: "Sales order",
    warehouse: "Warehouse",
    supplier: "Supplier",
    customer: "Customer",
    party: "Party",
    item: "Item",
    quantity: "Quantity",
    unit: "Unit",
    unitPrice: "Unit price",
    orderDate: "Order date",
    expectedDate: "Expected date",
    reference: "Reference",
    notes: "Notes",
    addLine: "Add line",
    removeLine: "Remove line",
    save: "Save confirmed order",
    saving: "Saving...",
    recent: "Recent orders",
    orderNo: "Order",
    type: "Type",
    status: "Status",
    lines: "Lines",
    fulfill: "Fulfill remaining",
    fulfilling: "Posting...",
    fulfillTitle: "Fulfillment details",
    lot: "Lot / serial",
    expiry: "Expiry date",
    cancel: "Cancel",
    postFulfillment: "Post fulfillment",
    confirmed: "Confirmed",
    partial: "Partially fulfilled",
    completed: "Completed",
    cancelled: "Cancelled",
    draft: "Draft",
    noOrders: "No commercial orders have been created yet.",
    noItems: "Create a sellable or purchasable item in the General Catalog first.",
    success: "Order saved successfully.",
    fulfillmentSuccess: "Order fulfillment posted successfully.",
  },
  ar: {
    addLine: "إضافة بند",
    removeLine: "حذف البند",
    title: "أوامر الشراء والبيع",
    description: "أنشئ طلب شراء أو بيع ثم نفّذه من خلال استلام أو تسليم قابل للتتبع.",
    create: "إنشاء طلب",
    purchase: "طلب شراء",
    sales: "طلب بيع",
    warehouse: "المستودع",
    supplier: "المورد",
    customer: "العميل",
    party: "الطرف",
    item: "الصنف",
    quantity: "الكمية",
    unit: "الوحدة",
    unitPrice: "سعر الوحدة",
    orderDate: "تاريخ الطلب",
    expectedDate: "التاريخ المتوقع",
    reference: "المرجع",
    notes: "ملاحظات",
    save: "حفظ الطلب المؤكد",
    saving: "جارٍ الحفظ...",
    recent: "أحدث الطلبات",
    orderNo: "الطلب",
    type: "النوع",
    status: "الحالة",
    lines: "البنود",
    fulfill: "تنفيذ المتبقي",
    fulfilling: "جارٍ الترحيل...",
    fulfillTitle: "بيانات التنفيذ",
    lot: "التشغيلة / المسلسل",
    expiry: "تاريخ الصلاحية",
    cancel: "إلغاء",
    postFulfillment: "ترحيل التنفيذ",
    confirmed: "مؤكد",
    partial: "منفذ جزئيًا",
    completed: "مكتمل",
    cancelled: "ملغى",
    draft: "مسودة",
    noOrders: "لم يتم إنشاء أي طلبات عامة حتى الآن.",
    noItems: "أنشئ صنفًا قابلًا للشراء أو البيع من الكتالوج العام أولًا.",
    success: "تم حفظ الطلب بنجاح.",
    fulfillmentSuccess: "تم ترحيل تنفيذ الطلب بنجاح.",
  },
} as const;

function statusLabel(status: CommercialOrderStatus, labels: { confirmed: string; partial: string; completed: string; cancelled: string; draft: string }) {
  return status === "CONFIRMED" ? labels.confirmed : status === "PARTIALLY_FULFILLED" ? labels.partial : status === "COMPLETED" ? labels.completed : status === "CANCELLED" ? labels.cancelled : labels.draft;
}

export function OrdersWorkspace({ locale, warehouses, parties, items, orders, canPurchase, canSell }: Props) {
  const labels = copy[locale];
  const router = useRouter();
  const [type, setType] = useState<CommercialOrderType>(canPurchase ? "PURCHASE" : "SALES");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [partyId, setPartyId] = useState("");
  const [lines, setLines] = useState<DraftOrderLine[]>([emptyOrderLine()]);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [fulfillingId, setFulfillingId] = useState<string | null>(null);
  const [fulfillmentOrder, setFulfillmentOrder] = useState<CommercialOrderWorkspaceRow | null>(null);
  const [fulfillmentQtyByLine, setFulfillmentQtyByLine] = useState<Record<string, string>>({});
  const [lotByLine, setLotByLine] = useState<Record<string, string>>({});
  const [expiryByLine, setExpiryByLine] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ severity: "success" | "error"; message: string } | null>(null);

  const activeParties = useMemo(() => parties.filter((party) => party.type === "BOTH" || (type === "PURCHASE" ? party.type === "SUPPLIER" : party.type === "CUSTOMER")), [parties, type]);
  const activeItems = useMemo(() => items.filter((item) => type === "PURCHASE" ? item.isPurchasable : item.isSellable), [items, type]);

  async function saveOrder() {
    const input: CreateCommercialOrderInput = {
      type,
      warehouseId,
      partyId,
      orderDate,
      expectedDate,
      reference,
      notes,
      lines: lines.map((line) => ({
        itemId: line.itemId,
        orderedQty: Number(line.quantity),
        unit: items.find((item) => item.id === line.itemId)?.unit ?? undefined,
        unitPrice: line.unitPrice ? Number(line.unitPrice) : undefined,
      })),
    };
    setSaving(true);
    setFeedback(null);
    const result = await createCommercialOrderAction(input);
    setSaving(false);
    if (!result.success) {
      setFeedback({ severity: "error", message: result.error });
      return;
    }
    setFeedback({ severity: "success", message: `${labels.success} ${result.data.orderNo}` });
    setPartyId("");
    setLines([emptyOrderLine()]);
    setReference("");
    setNotes("");
    router.refresh();
  }

  function updateLine(index: number, patch: Partial<DraftOrderLine>) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  }

  function openFulfillment(order: CommercialOrderWorkspaceRow) {
    setFulfillmentOrder(order);
    setFulfillmentQtyByLine(Object.fromEntries(order.lines.map((line) => [line.id, line.remainingQty])));
    setLotByLine({});
    setExpiryByLine({});
  }

  async function fulfill() {
    if (!fulfillmentOrder) return;
    setFulfillingId(fulfillmentOrder.id);
    setFeedback(null);
    const result = await fulfillCommercialOrderAction({
      orderId: fulfillmentOrder.id,
      lines: fulfillmentOrder.lines.map((line) => ({
        orderLineId: line.id,
        quantity: Number(fulfillmentQtyByLine[line.id] ?? line.remainingQty),
        lotNumber: lotByLine[line.id] || undefined,
        expiryDate: expiryByLine[line.id] || undefined,
      })),
    });
    setFulfillingId(null);
    if (!result.success) {
      setFeedback({ severity: "error", message: result.error });
      return;
    }
    setFeedback({ severity: "success", message: `${labels.fulfillmentSuccess} ${result.data.documentNo}` });
    setFulfillmentOrder(null);
    router.refresh();
  }

  return (
    <Stack spacing={2.25}>
      {feedback ? <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert> : null}
      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 1.5, md: 2.5 }, "&:last-child": { pb: { xs: 1.5, md: 2.5 } } }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.25} sx={{ alignItems: { md: "center" }, justifyContent: "space-between" }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}><AddShoppingCartOutlined color="primary" /><Stack><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.create}</Typography><Typography variant="body2" color="text.secondary">{labels.description}</Typography></Stack></Stack>
              <Stack direction="row" spacing={1}>
                <Button variant={type === "PURCHASE" ? "contained" : "outlined"} disabled={!canPurchase} startIcon={<LocalShippingOutlined />} onClick={() => { setType("PURCHASE"); setPartyId(""); setLines([emptyOrderLine()]); }}>{labels.purchase}</Button>
                <Button variant={type === "SALES" ? "contained" : "outlined"} disabled={!canSell} startIcon={<ShoppingCartOutlined />} onClick={() => { setType("SALES"); setPartyId(""); setLines([emptyOrderLine()]); }}>{labels.sales}</Button>
              </Stack>
            </Stack>
            {!activeItems.length ? <Alert severity="info">{labels.noItems}</Alert> : null}
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, md: 4 }}><TextField select fullWidth label={labels.warehouse} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>{warehouses.map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</MenuItem>)}</TextField></Grid>
              <Grid size={{ xs: 12, md: 4 }}><TextField select fullWidth required label={type === "PURCHASE" ? labels.supplier : labels.customer} value={partyId} onChange={(event) => setPartyId(event.target.value)}><MenuItem value="">{labels.party}</MenuItem>{activeParties.map((party) => <MenuItem key={party.id} value={party.id}>{party.name} ({party.code})</MenuItem>)}</TextField></Grid>
              <Grid size={{ xs: 6, md: 2 }}><TextField fullWidth type="date" label={labels.orderDate} value={orderDate} onChange={(event) => setOrderDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
              <Grid size={{ xs: 6, md: 2 }}><TextField fullWidth type="date" label={labels.expectedDate} value={expectedDate} onChange={(event) => setExpectedDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
              <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth label={labels.reference} value={reference} onChange={(event) => setReference(event.target.value)} /></Grid>
              <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth label={labels.notes} value={notes} onChange={(event) => setNotes(event.target.value)} /></Grid>
            </Grid>
            <Stack spacing={1.25}>
              {lines.map((line, index) => <Grid container spacing={1.25} key={`${index}-${line.itemId}`} sx={{ alignItems: "center" }}>
                <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth required label={labels.item} value={line.itemId} onChange={(event) => updateLine(index, { itemId: event.target.value })}><MenuItem value="">{labels.item}</MenuItem>{activeItems.map((item) => <MenuItem key={item.id} value={item.id}>{item.name} ({item.code})</MenuItem>)}</TextField></Grid>
                <Grid size={{ xs: 5, md: 2 }}><TextField fullWidth required type="number" label={labels.quantity} value={line.quantity} onChange={(event) => updateLine(index, { quantity: event.target.value })} slotProps={{ htmlInput: { min: 0.001, step: "any" } }} /></Grid>
                <Grid size={{ xs: 5, md: 2 }}><TextField fullWidth type="number" label={labels.unitPrice} value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: event.target.value })} slotProps={{ htmlInput: { min: 0, step: "any" } }} /></Grid>
                <Grid size={{ xs: 2, md: 2 }} sx={{ display: "flex", justifyContent: "flex-end" }}><Button color="error" aria-label={labels.removeLine} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))}><DeleteOutlineRounded /></Button></Grid>
              </Grid>)}
              <Button size="small" startIcon={<AddRounded />} onClick={() => setLines((current) => [...current, emptyOrderLine()])}>{labels.addLine}</Button>
            </Stack>
            <Stack direction="row" sx={{ justifyContent: "flex-end" }}><Button variant="contained" startIcon={<CheckCircleOutlined />} onClick={saveOrder} disabled={saving || !warehouseId || !partyId || lines.some((line) => !line.itemId) || !activeItems.length}>{saving ? labels.saving : labels.save}</Button></Stack>
          </Stack>
        </CardContent>
      </Card>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", p: 2 }}><AddShoppingCartOutlined color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.recent}</Typography></Stack>
        <Divider />
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.orderNo}</TableCell><TableCell>{labels.type}</TableCell><TableCell>{labels.party}</TableCell><TableCell>{labels.warehouse}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.lines}</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>
              {orders.map((order) => <TableRow key={order.id} hover><TableCell sx={{ fontWeight: 800 }}>{order.orderNo}<Typography variant="caption" sx={{ display: "block" }} color="text.secondary">{new Date(order.orderDate).toLocaleDateString(locale)}</Typography></TableCell><TableCell><Chip size="small" color={order.type === "PURCHASE" ? "info" : "primary"} label={order.type === "PURCHASE" ? labels.purchase : labels.sales} /></TableCell><TableCell>{order.partyName}</TableCell><TableCell>{order.warehouseName}</TableCell><TableCell><Chip size="small" color={order.status === "COMPLETED" ? "success" : order.status === "CANCELLED" ? "error" : "warning"} label={statusLabel(order.status, labels)} /></TableCell><TableCell>{order.lines.map((line) => `${line.itemCode}: ${line.fulfilledQty}/${line.orderedQty}`).join(" · ")}</TableCell><TableCell>{order.status !== "COMPLETED" && order.status !== "CANCELLED" ? <Button size="small" onClick={() => openFulfillment(order)} disabled={fulfillingId === order.id || (order.type === "PURCHASE" ? !canPurchase : !canSell)}>{fulfillingId === order.id ? labels.fulfilling : labels.fulfill}</Button> : null}</TableCell></TableRow>)}
              {!orders.length ? <TableRow><TableCell colSpan={7} align="center" sx={{ py: 5 }}>{labels.noOrders}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={Boolean(fulfillmentOrder)} onClose={() => setFulfillmentOrder(null)} fullWidth maxWidth="md">
        <DialogTitle>{labels.fulfillTitle}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            {fulfillmentOrder?.lines.map((line) => <Grid container spacing={1.25} key={line.id} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 3 }}><Typography variant="body2" sx={{ fontWeight: 750 }}>{line.itemName} ({line.itemCode})</Typography><Typography variant="caption" color="text.secondary">{line.remainingQty} {line.unit ?? ""}</Typography></Grid>
              <Grid size={{ xs: 6, md: 2 }}><TextField fullWidth size="small" required type="number" label={labels.quantity} value={fulfillmentQtyByLine[line.id] ?? line.remainingQty} onChange={(event) => setFulfillmentQtyByLine((current) => ({ ...current, [line.id]: event.target.value }))} slotProps={{ htmlInput: { min: 0.001, max: Number(line.remainingQty), step: "any" } }} /></Grid>
              <Grid size={{ xs: 6, md: 3 }}>{line.trackingMode !== "NONE" ? <TextField fullWidth size="small" required label={labels.lot} value={lotByLine[line.id] ?? ""} onChange={(event) => setLotByLine((current) => ({ ...current, [line.id]: event.target.value }))} /> : <Typography variant="caption" color="text.secondary">{labels.unit}</Typography>}</Grid>
              <Grid size={{ xs: 12, md: 4 }}>{line.trackingMode === "EXPIRY" ? <TextField fullWidth size="small" required type="date" label={labels.expiry} value={expiryByLine[line.id] ?? ""} onChange={(event) => setExpiryByLine((current) => ({ ...current, [line.id]: event.target.value }))} slotProps={{ inputLabel: { shrink: true } }} /> : null}</Grid>
            </Grid>)}
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setFulfillmentOrder(null)}>{labels.cancel}</Button><Button variant="contained" onClick={fulfill} disabled={!fulfillmentOrder || Boolean(fulfillingId)}>{fulfillingId ? labels.fulfilling : labels.postFulfillment}</Button></DialogActions>
      </Dialog>
    </Stack>
  );
}
