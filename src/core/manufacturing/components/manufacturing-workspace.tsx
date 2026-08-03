"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AddRounded,
  FactoryOutlined,
  PlayArrowRounded,
  ScienceOutlined,
  VerifiedRounded,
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
import {
  createBomAction,
  createProductionOrderAction,
  executeProductionOrderAction,
  reviewProductionOrderAction,
} from "../actions/manufacturing-actions";
import type {
  CreateBomInput,
  ManufacturingBomRow,
  ManufacturingOrderRow,
} from "../types";

type Props = {
  locale: "en" | "ar";
  boms: ManufacturingBomRow[];
  orders: ManufacturingOrderRow[];
  items: Array<{ id: string; code: string; name: string; kind: string; isManufacturable: boolean; unit: string | null }>;
  warehouses: Array<{ id: string; code: string; name: string }>;
  canManage: boolean;
  canApprove: boolean;
};

const copy = {
  en: {
    bom: "Bill of materials",
    bomHelp: "Define the raw material recipe for a finished good.",
    bomName: "BOM name",
    output: "Finished output",
    input: "Input material",
    quantity: "Quantity per batch",
    createBom: "Create BOM",
    order: "Production order",
    orderHelp: "Plan a batch and select its production warehouse.",
    bomSelect: "BOM",
    warehouse: "Warehouse",
    planned: "Planned quantity",
    outputLot: "Output lot / serial",
    checks: "Quality checks (comma separated)",
    createOrder: "Create order",
    execute: "Execute production",
    actual: "Actual output",
    waste: "Waste quantity",
    run: "Consume and output",
    recent: "Production orders",
    orderNo: "Order",
    status: "Status",
    product: "Output",
    quality: "Quality",
    release: "Release",
    noBoms: "No BOMs yet.",
    noOrders: "No production orders yet.",
    created: "Saved successfully.",
    failed: "Operation failed.",
    required: "Select an item and enter a positive quantity.",
  },
  ar: {
    bom: "قائمة المواد",
    bomHelp: "حدد الخامات المطلوبة لإنتاج منتج تام.",
    bomName: "اسم القائمة",
    output: "المنتج التام",
    input: "الخامة",
    quantity: "الكمية لكل دفعة",
    createBom: "إنشاء قائمة مواد",
    order: "أمر إنتاج",
    orderHelp: "خطط دفعة إنتاج وحدد المستودع.",
    bomSelect: "قائمة المواد",
    warehouse: "المستودع",
    planned: "الكمية المخططة",
    outputLot: "تشغيلة المنتج",
    checks: "فحوص الجودة مفصولة بفواصل",
    createOrder: "إنشاء أمر",
    execute: "تنفيذ الإنتاج",
    actual: "الإخراج الفعلي",
    waste: "كمية الهالك",
    run: "استهلاك وإخراج",
    recent: "أوامر الإنتاج",
    orderNo: "الأمر",
    status: "الحالة",
    product: "الإخراج",
    quality: "الجودة",
    release: "اعتماد",
    noBoms: "لا توجد قوائم مواد بعد.",
    noOrders: "لا توجد أوامر إنتاج بعد.",
    created: "تم الحفظ بنجاح.",
    failed: "فشلت العملية.",
    required: "اختر صنفًا وأدخل كمية صحيحة.",
  },
} as const;

export function ManufacturingWorkspace({ locale, boms, orders, items, warehouses, canManage, canApprove }: Props) {
  const labels = copy[locale];
  const router = useRouter();
  const [bomName, setBomName] = useState("");
  const [outputItemId, setOutputItemId] = useState("");
  const [inputItemId, setInputItemId] = useState("");
  const [inputQuantity, setInputQuantity] = useState("1");
  const [orderBomId, setOrderBomId] = useState(boms[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [plannedQuantity, setPlannedQuantity] = useState("1");
  const [outputLotNumber, setOutputLotNumber] = useState("");
  const [qualityChecks, setQualityChecks] = useState("");
  const [executeOrderId, setExecuteOrderId] = useState(orders[0]?.id ?? "");
  const [actualOutput, setActualOutput] = useState("1");
  const [waste, setWaste] = useState("0");
  const [message, setMessage] = useState<{ severity: "success" | "error"; text: string } | null>(null);

  const notify = (success: boolean, text?: string) => setMessage({ severity: success ? "success" : "error", text: text ?? (success ? labels.created : labels.failed) });

  const submitBom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!outputItemId || !inputItemId || Number(inputQuantity) <= 0) return notify(false, labels.required);
    const input: CreateBomInput = { name: bomName, outputItemId, lines: [{ inputItemId, quantity: Number(inputQuantity) }] };
    const result = await createBomAction(input);
    notify(result.success, result.success ? `${labels.created} ${result.bom.code}` : result.error);
    if (result.success) { setBomName(""); setOutputItemId(""); setInputItemId(""); router.refresh(); }
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await createProductionOrderAction({ bomId: orderBomId, warehouseId, plannedQuantity: Number(plannedQuantity), outputLotNumber: outputLotNumber || undefined, qualityCheckNames: qualityChecks.split(",").map((value) => value.trim()).filter(Boolean) });
    notify(result.success, result.success ? `${labels.created} ${result.order.orderNo}` : result.error);
    if (result.success) router.refresh();
  };

  const executeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await executeProductionOrderAction({ orderId: executeOrderId, actualOutputQty: Number(actualOutput), wasteQuantity: Number(waste), outputLotNumber: outputLotNumber || undefined });
    notify(result.success, result.success ? labels.created : result.error);
    if (result.success) router.refresh();
  };

  const releaseOrder = async (order: ManufacturingOrderRow) => {
    const result = await reviewProductionOrderAction({ orderId: order.id, decision: "RELEASED", checks: order.qualityChecks.map((check) => ({ id: check.id, status: "PASS" })) });
    notify(result.success, result.success ? labels.created : result.error);
    if (result.success) router.refresh();
  };

  return (
    <Stack spacing={2.25}>
      {message ? <Alert severity={message.severity} onClose={() => setMessage(null)}>{message.text}</Alert> : null}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper component="form" onSubmit={submitBom} variant="outlined" sx={{ p: 2, height: "100%" }}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><ScienceOutlined color="primary" /><Box><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.bom}</Typography><Typography variant="caption" color="text.secondary">{labels.bomHelp}</Typography></Box></Stack>
              <TextField fullWidth required label={labels.bomName} value={bomName} onChange={(event) => setBomName(event.target.value)} />
              <TextField select fullWidth required label={labels.output} value={outputItemId} onChange={(event) => setOutputItemId(event.target.value)}>{items.filter((item) => item.isManufacturable).map((item) => <MenuItem key={item.id} value={item.id}>{item.name} ({item.code})</MenuItem>)}</TextField>
              <TextField select fullWidth required label={labels.input} value={inputItemId} onChange={(event) => setInputItemId(event.target.value)}>{items.filter((item) => item.id !== outputItemId && item.kind !== "SERVICE").map((item) => <MenuItem key={item.id} value={item.id}>{item.name} ({item.code})</MenuItem>)}</TextField>
              <TextField fullWidth required type="number" label={labels.quantity} value={inputQuantity} onChange={(event) => setInputQuantity(event.target.value)} slotProps={{ htmlInput: { min: 0.001, step: "any" } }} />
              <Button type="submit" variant="contained" disabled={!canManage} startIcon={<AddRounded />}>{labels.createBom}</Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper component="form" onSubmit={submitOrder} variant="outlined" sx={{ p: 2, height: "100%" }}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><FactoryOutlined color="primary" /><Box><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.order}</Typography><Typography variant="caption" color="text.secondary">{labels.orderHelp}</Typography></Box></Stack>
              <TextField select fullWidth required label={labels.bomSelect} value={orderBomId} onChange={(event) => setOrderBomId(event.target.value)}>{boms.map((bom) => <MenuItem key={bom.id} value={bom.id}>{bom.code} · {bom.name}</MenuItem>)}</TextField>
              <TextField select fullWidth required label={labels.warehouse} value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}>{warehouses.map((warehouse) => <MenuItem key={warehouse.id} value={warehouse.id}>{warehouse.name}</MenuItem>)}</TextField>
              <TextField fullWidth required type="number" label={labels.planned} value={plannedQuantity} onChange={(event) => setPlannedQuantity(event.target.value)} slotProps={{ htmlInput: { min: 0.001, step: "any" } }} />
              <TextField fullWidth label={labels.outputLot} value={outputLotNumber} onChange={(event) => setOutputLotNumber(event.target.value)} />
              <TextField fullWidth label={labels.checks} value={qualityChecks} onChange={(event) => setQualityChecks(event.target.value)} />
              <Button type="submit" variant="contained" disabled={!canManage || !boms.length} startIcon={<FactoryOutlined />}>{labels.createOrder}</Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper component="form" onSubmit={executeOrder} variant="outlined" sx={{ p: 2, height: "100%" }}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><PlayArrowRounded color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.execute}</Typography></Stack>
              <TextField select fullWidth required label={labels.orderNo} value={executeOrderId} onChange={(event) => setExecuteOrderId(event.target.value)}>{orders.filter((order) => ["PLANNED", "IN_PROGRESS"].includes(order.status)).map((order) => <MenuItem key={order.id} value={order.id}>{order.orderNo} · {order.outputItemName}</MenuItem>)}</TextField>
              <TextField fullWidth required type="number" label={labels.actual} value={actualOutput} onChange={(event) => setActualOutput(event.target.value)} slotProps={{ htmlInput: { min: 0.001, step: "any" } }} />
              <TextField fullWidth type="number" label={labels.waste} value={waste} onChange={(event) => setWaste(event.target.value)} slotProps={{ htmlInput: { min: 0, step: "any" } }} />
              <Button type="submit" variant="contained" disabled={!canManage || !executeOrderId} startIcon={<PlayArrowRounded />}>{labels.run}</Button>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", p: 2 }}><VerifiedRounded color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{labels.recent}</Typography></Stack>
        <Divider />
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow><TableCell>{labels.orderNo}</TableCell><TableCell>{labels.product}</TableCell><TableCell>{labels.status}</TableCell><TableCell>{labels.warehouse}</TableCell><TableCell>{labels.quality}</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>
              {orders.map((order) => <TableRow key={order.id} hover><TableCell sx={{ fontWeight: 800 }}>{order.orderNo}</TableCell><TableCell>{order.outputItemName}</TableCell><TableCell><Chip size="small" label={order.status} color={order.status === "RELEASED" ? "success" : order.status === "REJECTED" ? "error" : "default"} /></TableCell><TableCell>{order.warehouseName}</TableCell><TableCell>{order.qualityCheckCount}</TableCell><TableCell align="right">{order.status === "QUALITY_REVIEW" && canApprove ? <Button size="small" onClick={() => releaseOrder(order)}>{labels.release}</Button> : null}</TableCell></TableRow>)}
              {!orders.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>{labels.noOrders}</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}
