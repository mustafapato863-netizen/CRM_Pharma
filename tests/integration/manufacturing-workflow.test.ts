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
import {
  createBomAction,
  createProductionOrderAction,
  executeProductionOrderAction,
  reviewProductionOrderAction,
} from "@/core/manufacturing/actions/manufacturing-actions";

const authMock = vi.mocked(auth);

describe("manufacturing workflow", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();
  const warehouseId = randomUUID();
  const rawItemId = randomUUID();
  const outputItemId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({ data: { id: tenantId, legalName: "Manufacturing Test", displayName: "Manufacturing Test", slug: `manufacturing-${tenantId.slice(0, 8)}` } });
    await prisma.user.create({ data: { id: userId, name: "Manufacturing Test", email: `manufacturing-${userId}@test.local`, passwordHash: "test", permissions: { stock: true, products: true, stockInCreate: true } } });
    await prisma.tenantMembership.create({ data: { tenantId, userId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { stock: true, products: true, stockInCreate: true, manufacturing: true, manufacturingCreate: true, manufacturingApprove: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true } });
    await prisma.warehouse.create({ data: { id: warehouseId, tenantId, code: "MAIN", name: "Main" } });
    await prisma.item.createMany({
      data: [
        { id: rawItemId, tenantId, code: "RAW-TEST", name: "Raw material", searchName: "raw material", kind: "RAW_MATERIAL", trackingMode: "NONE" },
        { id: outputItemId, tenantId, code: "FG-TEST", name: "Finished good", searchName: "finished good", kind: "FINISHED_GOOD", trackingMode: "NONE", isManufacturable: true },
      ],
    });
    authMock.mockResolvedValue({ user: { id: userId, email: `manufacturing-${userId}@test.local`, tenantId, tenantRole: "OWNER", permissions: { stock: true, products: true, stockInCreate: true } } } as never);
  });

  afterAll(async () => {
    await prisma.tenant.deleteMany({ where: { id: tenantId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("receives raw material, executes a BOM, and records output movements", async () => {
    const receipt = await createInventoryDocumentAction({ type: "RECEIPT", warehouseId, lines: [{ itemId: rawItemId, quantity: 5, unit: "kg" }] });
    expect(receipt.success).toBe(true);

    const bom = await createBomAction({ name: "Test recipe", outputItemId, lines: [{ inputItemId: rawItemId, quantity: 2, unit: "kg" }] });
    expect(bom.success).toBe(true);
    if (!bom.success) return;

    const order = await createProductionOrderAction({ bomId: bom.bom.id, warehouseId, plannedQuantity: 2 });
    expect(order.success).toBe(true);
    if (!order.success) return;

    const execution = await executeProductionOrderAction({ orderId: order.order.id, actualOutputQty: 2 });
    expect(execution.success).toBe(true);

    const saved = await prisma.productionOrder.findUnique({ where: { id: order.order.id }, select: { status: true, actualOutputQty: true } });
    expect(saved?.status).toBe("RELEASED");
    expect(saved?.actualOutputQty.toString()).toBe("2");
    const movementCount = await prisma.inventoryMovement.count({ where: { tenantId, productionOrderId: order.order.id } });
    expect(movementCount).toBe(2);
  });

  it("does not release failed quality and removes rejected output", async () => {
    const bom = await createBomAction({ name: "Quality recipe", outputItemId, lines: [{ inputItemId: rawItemId, quantity: 1, unit: "kg" }] });
    expect(bom.success).toBe(true);
    if (!bom.success) return;
    const order = await createProductionOrderAction({ bomId: bom.bom.id, warehouseId, plannedQuantity: 1, qualityCheckNames: ["Temperature"] });
    expect(order.success).toBe(true);
    if (!order.success) return;
    const execution = await executeProductionOrderAction({ orderId: order.order.id, actualOutputQty: 1 });
    expect(execution.success).toBe(true);
    const check = await prisma.productionQualityCheck.findFirst({ where: { tenantId, productionOrderId: order.order.id }, select: { id: true } });
    expect(check).not.toBeNull();
    if (!check) return;
    const release = await reviewProductionOrderAction({ orderId: order.order.id, decision: "RELEASED", checks: [{ id: check.id, status: "FAIL" }] });
    expect(release.success).toBe(false);
    const rejection = await reviewProductionOrderAction({ orderId: order.order.id, decision: "REJECTED", checks: [{ id: check.id, status: "FAIL" }] });
    expect(rejection.success).toBe(true);
    const saved = await prisma.productionOrder.findUnique({ where: { id: order.order.id }, select: { status: true } });
    expect(saved?.status).toBe("REJECTED");
  });
});
