import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// server-only is a Next.js marker, so Vitest must provide it as a virtual module.
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createInventoryDocumentAction } from "@/core/inventory/actions/inventory-document-actions";

const authMock = vi.mocked(auth);

describe("generic inventory tenant isolation", () => {
  const tenantAId = randomUUID();
  const tenantBId = randomUUID();
  const userAId = randomUUID();
  const userBId = randomUUID();
  const warehouseAId = randomUUID();
  const warehouseA2Id = randomUUID();
  const warehouseBId = randomUUID();
  const itemAId = randomUUID();
  const itemBId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.createMany({
      data: [
        { id: tenantAId, legalName: "Isolation A", displayName: "Isolation A", slug: `isolation-a-${tenantAId.slice(0, 8)}` },
        { id: tenantBId, legalName: "Isolation B", displayName: "Isolation B", slug: `isolation-b-${tenantBId.slice(0, 8)}` },
      ],
    });
    await prisma.user.createMany({
      data: [
        { id: userAId, name: "Isolation A", email: `isolation-a-${userAId}@test.local`, passwordHash: "test", permissions: { stock: true, stockInCreate: true, stockOutCreate: true } },
        { id: userBId, name: "Isolation B", email: `isolation-b-${userBId}@test.local`, passwordHash: "test", permissions: { stock: true, stockInCreate: true, stockOutCreate: true } },
      ],
    });
    await prisma.tenantMembership.createMany({
      data: [
        { tenantId: tenantAId, userId: userAId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { stock: true, stockInCreate: true, stockOutCreate: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true },
        { tenantId: tenantBId, userId: userBId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { stock: true, stockInCreate: true, stockOutCreate: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true },
      ],
    });
    await prisma.warehouse.createMany({
      data: [
        { id: warehouseAId, tenantId: tenantAId, code: "MAIN", name: "A Main" },
        { id: warehouseA2Id, tenantId: tenantAId, code: "SECOND", name: "A Secondary" },
        { id: warehouseBId, tenantId: tenantBId, code: "MAIN", name: "B Main" },
      ],
    });
    await prisma.item.createMany({
      data: [
        { id: itemAId, tenantId: tenantAId, code: "ITEM-A", name: "Item A", searchName: "item a", kind: "RAW_MATERIAL", trackingMode: "NONE" },
        { id: itemBId, tenantId: tenantBId, code: "ITEM-B", name: "Item B", searchName: "item b", kind: "RAW_MATERIAL", trackingMode: "NONE" },
      ],
    });
    authMock.mockResolvedValue({
      user: {
        id: userAId,
        email: `isolation-a-${userAId}@test.local`,
        permissions: { stock: true, stockInCreate: true, stockOutCreate: true },
        tenantId: tenantAId,
        tenantRole: "OWNER",
      },
    } as never);
  });

  afterAll(async () => {
    await prisma.tenant.deleteMany({ where: { id: { in: [tenantAId, tenantBId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
    await prisma.$disconnect();
  });

  it("rejects a cross-tenant warehouse or item payload", async () => {
    const warehouseAttempt = await createInventoryDocumentAction({
      type: "RECEIPT",
      warehouseId: warehouseBId,
      lines: [{ itemId: itemAId, quantity: 1 }],
    });
    expect(warehouseAttempt.success).toBe(false);
    expect(warehouseAttempt.error).toContain("Warehouse does not belong");

    const itemAttempt = await createInventoryDocumentAction({
      type: "RECEIPT",
      warehouseId: warehouseAId,
      lines: [{ itemId: itemBId, quantity: 1 }],
    });
    expect(itemAttempt.success).toBe(false);
    expect(itemAttempt.error).toContain("items do not belong");
  });

  it("posts receipts and blocks delivery above the tenant balance", async () => {
    const receipt = await createInventoryDocumentAction({
      type: "RECEIPT",
      warehouseId: warehouseAId,
      lines: [{ itemId: itemAId, quantity: 5, unit: "kg" }],
    });
    expect(receipt.success).toBe(true);

    const tooLargeDelivery = await createInventoryDocumentAction({
      type: "DELIVERY",
      warehouseId: warehouseAId,
      lines: [{ itemId: itemAId, quantity: 6, unit: "kg" }],
    });
    expect(tooLargeDelivery.success).toBe(false);
    expect(tooLargeDelivery.error).toContain("Insufficient stock");

    const delivery = await createInventoryDocumentAction({
      type: "DELIVERY",
      warehouseId: warehouseAId,
      lines: [{ itemId: itemAId, quantity: 3, unit: "kg" }],
    });
    expect(delivery.success).toBe(true);

    const transfer = await createInventoryDocumentAction({
      type: "TRANSFER",
      warehouseId: warehouseAId,
      targetWarehouseId: warehouseA2Id,
      lines: [{ itemId: itemAId, quantity: 1, unit: "kg" }],
    });
    expect(transfer.success).toBe(true);

    const movements = await prisma.inventoryMovement.findMany({
      where: { tenantId: tenantAId, itemId: itemAId },
      select: { direction: true, quantity: true },
    });
    expect(movements).toHaveLength(4);
  });
});
