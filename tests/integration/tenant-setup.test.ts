import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// server-only is a Next.js marker, so Vitest must provide it as a virtual module.
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { completeTenantSetupAction } from "@/core/onboarding/actions/setup-actions";

const authMock = vi.mocked(auth);

describe("tenant setup templates", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({ data: { id: tenantId, legalName: "Setup Test", displayName: "Setup Test", slug: `setup-${tenantId.slice(0, 8)}` } });
    await prisma.user.create({ data: { id: userId, name: "Setup Test", email: `setup-${userId}@test.local`, passwordHash: "test", permissions: { settings: true } } });
    await prisma.tenantMembership.create({ data: { tenantId, userId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { settings: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true } });
    authMock.mockResolvedValue({ user: { id: userId, email: `setup-${userId}@test.local`, tenantId, tenantRole: "OWNER", permissions: { settings: true } } } as never);
  });

  afterAll(async () => {
    await prisma.tenant.deleteMany({ where: { id: tenantId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("applies an industry template idempotently", async () => {
    const first = await completeTenantSetupAction({ industryProfile: "FOOD_MANUFACTURING", companySize: "SMALL", operatingMode: "ADVANCED", currency: "EGP", timezone: "Africa/Cairo", defaultLocale: "ar", warehouseName: "مصنع الاختبار" });
    expect(first.success).toBe(true);
    const second = await completeTenantSetupAction({ industryProfile: "FOOD_MANUFACTURING", companySize: "SMALL", operatingMode: "ADVANCED", currency: "EGP", timezone: "Africa/Cairo", defaultLocale: "ar", warehouseName: "مصنع الاختبار" });
    expect(second.success).toBe(true);
    expect(await prisma.warehouse.count({ where: { tenantId } })).toBe(1);
    expect(await prisma.tenantModule.count({ where: { tenantId } })).toBe(7);
    expect(await prisma.itemCategory.count({ where: { tenantId } })).toBe(3);
    expect(await prisma.unitOfMeasure.count({ where: { tenantId } })).toBe(3);
  });
});
