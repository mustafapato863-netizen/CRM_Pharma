import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// server-only is a Next.js marker, so Vitest must provide it as a virtual module.
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createCommercialOrderAction, fulfillCommercialOrderAction } from "@/core/orders/order-actions";

const authMock = vi.mocked(auth);

describe("commercial orders", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();
  const warehouseId = randomUUID();
  const itemId = randomUUID();
  const secondItemId = randomUUID();
  const supplierId = randomUUID();
  const customerId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({ data: { id: tenantId, legalName: "Orders Test", displayName: "Orders Test", slug: `orders-${tenantId.slice(0, 8)}` } });
    await prisma.user.create({ data: { id: userId, name: "Orders Test", email: `orders-${userId}@test.local`, passwordHash: "test", permissions: { stock: true, stockInCreate: true, stockOutCreate: true } } });
  await prisma.tenantMembership.create({ data: { tenantId, userId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { stock: true, stockInCreate: true, stockOutCreate: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true } });
    await prisma.warehouse.create({ data: { id: warehouseId, tenantId, code: "MAIN", name: "Main warehouse" } });
    await prisma.item.create({ data: { id: itemId, tenantId, code: "ITEM-ORDER", name: "Order item", searchName: "order item", kind: "RAW_MATERIAL", trackingMode: "NONE", unit: "kg", isPurchasable: true, isSellable: true } });
    await prisma.item.create({ data: { id: secondItemId, tenantId, code: "ITEM-ORDER-2", name: "Second order item", searchName: "second order item", kind: "RAW_MATERIAL", trackingMode: "NONE", unit: "box", isPurchasable: true, isSellable: true } });
    await prisma.party.createMany({ data: [
      { id: supplierId, tenantId, code: "SUP-ORDER", name: "Order supplier", searchName: "order supplier", type: "SUPPLIER" },
      { id: customerId, tenantId, code: "CUS-ORDER", name: "Order customer", searchName: "order customer", type: "CUSTOMER" },
    ] });
    authMock.mockResolvedValue({ user: { id: userId, email: `orders-${userId}@test.local`, permissions: { stock: true, stockInCreate: true, stockOutCreate: true }, tenantId, tenantRole: "OWNER" } } as never);
  });

  afterAll(async () => {
    await prisma.commercialOrder.deleteMany({ where: { tenantId } });
    await prisma.party.deleteMany({ where: { id: { in: [supplierId, customerId] } } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("fulfills purchase and sales orders through inventory documents", async () => {
    const purchase = await createCommercialOrderAction({ type: "PURCHASE", warehouseId, partyId: supplierId, lines: [{ itemId, orderedQty: 10, unit: "kg", unitPrice: 12 }] });
    expect(purchase.success).toBe(true);
    if (!purchase.success) return;
    const purchaseFulfillment = await fulfillCommercialOrderAction({ orderId: purchase.data.id });
    expect(purchaseFulfillment.success).toBe(true);

    const sales = await createCommercialOrderAction({ type: "SALES", warehouseId, partyId: customerId, lines: [{ itemId, orderedQty: 4, unit: "kg", unitPrice: 20 }] });
    expect(sales.success).toBe(true);
    if (!sales.success) return;
    const salesFulfillment = await fulfillCommercialOrderAction({ orderId: sales.data.id });
    expect(salesFulfillment.success).toBe(true);

    const [purchaseRow, salesRow, movements] = await Promise.all([
      prisma.commercialOrder.findUnique({ where: { id: purchase.data.id }, select: { status: true } }),
      prisma.commercialOrder.findUnique({ where: { id: sales.data.id }, select: { status: true } }),
      prisma.inventoryMovement.findMany({ where: { tenantId, itemId }, select: { direction: true, quantity: true } }),
    ]);
    expect(purchaseRow?.status).toBe("COMPLETED");
    expect(salesRow?.status).toBe("COMPLETED");
    expect(movements).toHaveLength(2);
    expect(movements.reduce((sum, movement) => sum + (movement.direction === "IN" ? Number(movement.quantity) : -Number(movement.quantity)), 0)).toBe(6);
  });

  it("blocks sales fulfillment above available stock", async () => {
    const sales = await createCommercialOrderAction({ type: "SALES", warehouseId, partyId: customerId, lines: [{ itemId, orderedQty: 100, unit: "kg" }] });
    expect(sales.success).toBe(true);
    if (!sales.success) return;
    const result = await fulfillCommercialOrderAction({ orderId: sales.data.id });
    expect(result.success).toBe(false);
    expect(result.error).toContain("Insufficient stock");
    const order = await prisma.commercialOrder.findUnique({ where: { id: sales.data.id }, select: { status: true } });
    expect(order?.status).toBe("CONFIRMED");
  });

  it("supports multi-line orders and partial fulfillment quantities", async () => {
    const order = await createCommercialOrderAction({ type: "PURCHASE", warehouseId, partyId: supplierId, lines: [
      { itemId, orderedQty: 6, unit: "kg", unitPrice: 12 },
      { itemId: secondItemId, orderedQty: 3, unit: "box", unitPrice: 8 },
    ] });
    expect(order.success).toBe(true);
    if (!order.success) return;

    const orderLines = await prisma.commercialOrderLine.findMany({ where: { orderId: order.data.id }, orderBy: { itemId: "asc" }, select: { id: true, itemId: true } });
    expect(orderLines).toHaveLength(2);
    const firstLine = orderLines.find((line) => line.itemId === itemId);
    const secondLine = orderLines.find((line) => line.itemId === secondItemId);
    expect(firstLine).toBeDefined();
    expect(secondLine).toBeDefined();
    if (!firstLine || !secondLine) return;

    const firstFulfillment = await fulfillCommercialOrderAction({ orderId: order.data.id, lines: [{ orderLineId: firstLine.id, quantity: 2 }] });
    expect(firstFulfillment.success).toBe(true);
    expect((await prisma.commercialOrder.findUnique({ where: { id: order.data.id }, select: { status: true } }))?.status).toBe("PARTIALLY_FULFILLED");

    const secondFulfillment = await fulfillCommercialOrderAction({ orderId: order.data.id, lines: [{ orderLineId: secondLine.id, quantity: 3 }] });
    expect(secondFulfillment.success).toBe(true);
    expect((await prisma.commercialOrder.findUnique({ where: { id: order.data.id }, select: { status: true } }))?.status).toBe("PARTIALLY_FULFILLED");

    const finalFulfillment = await fulfillCommercialOrderAction({ orderId: order.data.id, lines: [{ orderLineId: firstLine.id, quantity: 4 }] });
    expect(finalFulfillment.success).toBe(true);
    expect((await prisma.commercialOrder.findUnique({ where: { id: order.data.id }, select: { status: true } }))?.status).toBe("COMPLETED");
  });
});
