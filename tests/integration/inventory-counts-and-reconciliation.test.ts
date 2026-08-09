import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// server-only is a Next.js marker, so Vitest must provide it as a virtual module.
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createInventoryDocumentAction } from "@/core/inventory/actions/inventory-document-actions";
import { approveStockCountAction, createStockCountAction, submitStockCountAction } from "@/core/inventory/counts/stock-count-actions";
import { reconcileInvoicePaymentsAction } from "@/features/payments/reconciliation/payment-reconciliation-actions";

const authMock = vi.mocked(auth);

describe("inventory count and reconciliation hardening", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();
  const warehouseId = randomUUID();
  const itemId = randomUUID();
  const lotItemId = randomUUID();
  const partyId = randomUUID();
  const invoiceId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({ data: { id: tenantId, legalName: "Hardening Test", displayName: "Hardening Test", slug: `hardening-${tenantId.slice(0, 8)}` } });
    await prisma.user.create({ data: { id: userId, name: "Hardening Test", email: `hardening-${userId}@test.local`, passwordHash: "test", permissions: { stock: true, stockInCreate: true, stockOutCreate: true, stockAdjustCreate: true, stockAdjustApprove: true, returnsCreate: true, ledger: true, paymentsCreate: true } } });
    await prisma.tenantMembership.create({ data: { tenantId, userId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { stock: true, stockInCreate: true, stockOutCreate: true, stockAdjustCreate: true, stockAdjustApprove: true, returnsCreate: true, ledger: true, paymentsCreate: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true } });
    await prisma.warehouse.create({ data: { id: warehouseId, tenantId, code: "MAIN", name: "Main warehouse" } });
    await prisma.item.create({ data: { id: itemId, tenantId, code: "RAW-001", name: "Raw material", searchName: "raw material", kind: "RAW_MATERIAL", trackingMode: "NONE", unit: "kg" } });
    await prisma.item.create({ data: { id: lotItemId, tenantId, code: "LOT-001", name: "Lot material", searchName: "lot material", kind: "RAW_MATERIAL", trackingMode: "LOT", unit: "kg" } });
    await prisma.party.create({ data: { id: partyId, tenantId, code: "CUS-001", name: "Test customer", searchName: "test customer", type: "CUSTOMER" } });
    await prisma.invoice.create({ data: { id: invoiceId, tenantId, invoiceNumber: "SAL-HARDENING-001", type: "SALES", partyId, createdById: userId, grandTotal: 100, paidAmount: 0, remainingAmount: 100 } });
    await prisma.paymentRecord.create({ data: { tenantId, invoiceId, partyId, direction: "IN", amount: 40, method: "CASH", createdById: userId } });
    authMock.mockResolvedValue({ user: { id: userId, email: `hardening-${userId}@test.local`, permissions: { stock: true, stockInCreate: true, stockOutCreate: true, stockAdjustCreate: true, stockAdjustApprove: true, returnsCreate: true, ledger: true, paymentsCreate: true }, tenantId, tenantRole: "OWNER" } } as never);
  });

  afterAll(async () => {
    await prisma.invoice.delete({ where: { id: invoiceId } });
    await prisma.party.delete({ where: { id: partyId } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("creates, submits, and approves a count adjustment", async () => {
    const receipt = await createInventoryDocumentAction({ type: "RECEIPT", warehouseId, lines: [{ itemId, quantity: 10, unit: "kg" }] });
    expect(receipt.success).toBe(true);

    const draft = await createStockCountAction({ warehouseId, lines: [{ itemId, countedQty: 7 }] });
    expect(draft.success).toBe(true);
    if (!draft.success) return;
    expect((await submitStockCountAction(draft.data.id)).success).toBe(true);
    const approved = await approveStockCountAction(draft.data.id);
    expect(approved.success).toBe(true);

    const count = await prisma.inventoryCount.findUnique({ where: { id: draft.data.id }, select: { status: true, adjustmentDocument: { select: { type: true } } } });
    expect(count?.status).toBe("APPROVED");
    expect(count?.adjustmentDocument?.type).toBe("ADJUSTMENT");
    const balance = await prisma.inventoryMovement.groupBy({ by: ["direction"], where: { tenantId, warehouseId, itemId }, _sum: { quantity: true } });
    expect(balance.reduce((sum, row) => sum + (row.direction === "IN" ? Number(row._sum.quantity) : -Number(row._sum.quantity)), 0)).toBe(7);
  });

  it("requires and enforces source documents for returns", async () => {
    const delivery = await createInventoryDocumentAction({ type: "DELIVERY", warehouseId, partyId, lines: [{ itemId, quantity: 2, unit: "kg" }] });
    expect(delivery.success).toBe(true);
    if (!delivery.success) return;

    const firstReturn = await createInventoryDocumentAction({ type: "RETURN", warehouseId, partyId, sourceDocumentId: delivery.data.id, returnDirection: "FROM_CUSTOMER", lines: [{ itemId, quantity: 1, unit: "kg" }] });
    expect(firstReturn.success).toBe(true);
    const excessReturn = await createInventoryDocumentAction({ type: "RETURN", warehouseId, partyId, sourceDocumentId: delivery.data.id, returnDirection: "FROM_CUSTOMER", lines: [{ itemId, quantity: 2, unit: "kg" }] });
    expect(excessReturn.success).toBe(false);
    expect(excessReturn.error).toContain("remaining source quantity");
  });

  it("captures lot-aware stock counts and rejects missing lot references", async () => {
    const receipt = await createInventoryDocumentAction({ type: "RECEIPT", warehouseId, lines: [{ itemId: lotItemId, quantity: 10, unit: "kg", lotNumber: "LOT-001" }] });
    expect(receipt.success).toBe(true);

    const missingLot = await createStockCountAction({ warehouseId, lines: [{ itemId: lotItemId, countedQty: 10 }] });
    expect(missingLot.success).toBe(false);
    expect(missingLot.error).toContain("lot or serial");

    const count = await createStockCountAction({ warehouseId, lines: [{ itemId: lotItemId, countedQty: 8, lotNumber: "LOT-001" }] });
    expect(count.success).toBe(true);
    if (!count.success) return;
    const line = await prisma.inventoryCountLine.findFirst({ where: { countId: count.data.id }, select: { lotNumber: true, expectedQty: true, countedQty: true } });
    expect(line?.lotNumber).toBe("LOT-001");
    expect(line?.expectedQty.toString()).toBe("10");
    expect(line?.countedQty.toString()).toBe("8");
  });

  it("reconciles invoice totals from payment records", async () => {
    const result = await reconcileInvoicePaymentsAction(invoiceId);
    expect(result.success).toBe(true);
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, select: { paidAmount: true, remainingAmount: true, paymentStatus: true } });
    expect(invoice?.paidAmount.toString()).toBe("40");
    expect(invoice?.remainingAmount.toString()).toBe("60");
    expect(invoice?.paymentStatus).toBe("PARTIAL");
  });
});
