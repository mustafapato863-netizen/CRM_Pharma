import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findLocalCrmAnswer } from "@/features/assistant/utils/local-crm-knowledge";
import { askAssistantAction } from "@/features/assistant/actions/assistant-actions";

const authMock = vi.mocked(auth);

describe("local CRM assistant database retrieval", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();
  const productId = randomUUID();
  const batchId = randomUUID();
  const partyId = randomUUID();
  const movementInId = randomUUID();
  const movementOutId = randomUUID();
  const ledgerId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({
      data: {
        id: tenantId,
        legalName: "Local AI Test Pharmacy",
        displayName: "Local AI Test Pharmacy",
        slug: `local-ai-${tenantId.slice(0, 8)}`,
        currency: "EGP",
      },
    });
    await prisma.user.create({
      data: {
        id: userId,
        name: "Local AI Test User",
        email: `local-ai-${userId}@test.local`,
        passwordHash: "test",
        permissions: {
          dashboard: true,
          products: true,
          stock: true,
          expiryAlerts: true,
          parties: true,
          ledger: true,
          reports: true,
        },
      },
    });
    await prisma.tenantMembership.create({
      data: {
        tenantId,
        userId,
        role: "OWNER",
        roleTemplateKey: "common.owner",
        permissions: { dashboard: true, products: true, stock: true, expiryAlerts: true, parties: true, ledger: true, reports: true },
        dataScope: "TENANT",
        status: "ACTIVE",
        isDefault: true,
      },
    });
    await prisma.product.create({
      data: {
        id: productId,
        tenantId,
        code: "LOCAL-AI-001",
        name: "Local AI Test Medicine",
        searchName: "local ai test medicine",
        type: "MEDICINE",
        unit: "box",
      },
    });
    await prisma.batch.create({
      data: {
        id: batchId,
        tenantId,
        productId,
        batchNumber: "LOCAL-BATCH-001",
        expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        openingQty: 0,
      },
    });
    await prisma.stockMovement.createMany({
      data: [
        {
          id: movementInId,
          tenantId,
          productId,
          batchId,
          userId,
          type: "STOCK_IN",
          quantity: 20,
          reference: "LOCAL-AI-IN",
        },
        {
          id: movementOutId,
          tenantId,
          productId,
          batchId,
          userId,
          type: "STOCK_OUT",
          quantity: 5,
          reference: "LOCAL-AI-OUT",
        },
      ],
    });
    await prisma.party.create({
      data: {
        id: partyId,
        tenantId,
        code: "LOCAL-CUS-001",
        name: "Local AI Test Customer",
        searchName: "local ai test customer",
        type: "CUSTOMER",
        openingBalance: 10,
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        id: ledgerId,
        tenantId,
        partyId,
        userId,
        type: "CUSTOMER_BALANCE",
        status: "PENDING",
        amount: 40,
      },
    });
    authMock.mockResolvedValue({
      user: {
        id: userId,
        email: `local-ai-${userId}@test.local`,
        tenantId,
        tenantRole: "OWNER",
        permissions: {
          dashboard: true,
          products: true,
          stock: true,
          expiryAlerts: true,
          parties: true,
          ledger: true,
          reports: true,
        },
      },
    } as never);
  });

  afterAll(async () => {
    await prisma.ledgerEntry.delete({ where: { id: ledgerId } });
    await prisma.party.delete({ where: { id: partyId } });
    await prisma.stockMovement.deleteMany({ where: { id: { in: [movementInId, movementOutId] } } });
    await prisma.batch.delete({ where: { id: batchId } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.tenantMembership.delete({ where: { tenantId_userId: { tenantId, userId } } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.user.delete({ where: { id: userId } });
  });

  it("answers stock from opening quantity and movements", async () => {
    const answer = await findLocalCrmAnswer("How much stock do we have for Local AI Test Medicine?", "en");
    expect(answer?.intent).toBe("productStock");
    expect(answer?.text).toContain("15");
    expect(answer?.text).toContain("LOCAL-AI-001");
  });

  it("uses the local database answer through the server action and logs LOCAL learning data", async () => {
    const result = await askAssistantAction(
      "How much stock do we have for Local AI Test Medicine?",
      [],
      { locale: "en", pagePath: "/dashboard" },
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.source).toBe("LOCAL");
      expect(result.text).toContain("15");
    }

    const question = await prisma.assistantQuestion.findFirst({
      where: { tenantId, sampleText: "How much stock do we have for Local AI Test Medicine?" },
      select: { source: true, localCount: true },
    });
    expect(question?.source).toBe("LOCAL");
    expect(question?.localCount).toBeGreaterThanOrEqual(1);
  });

  it("answers expiry and party balance questions from tenant-scoped data", async () => {
    const expiry = await findLocalCrmAnswer("Which products are expiring?", "en");
    expect(expiry?.intent).toBe("expiry");
    expect(expiry?.text).toContain("LOCAL-BATCH-001");

    const balance = await findLocalCrmAnswer("What is the balance for Local AI Test Customer?", "en");
    expect(balance?.intent).toBe("partyBalance");
    expect(balance?.text).toContain("50");
  });

  it("returns a safe permission response without exposing records", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: userId, tenantId, permissions: {} },
    } as never);
    const answer = await findLocalCrmAnswer("How much stock do we have for Local AI Test Medicine?", "en");
    expect(answer?.text).toContain("does not have permission");
    expect(answer?.text).not.toContain("LOCAL-AI-001");
  });
});
