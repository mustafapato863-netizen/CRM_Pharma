import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// server-only is a Next.js marker, so Vitest must provide it as a virtual module.
// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { changeTenantPlanAction, getSubscriptionWorkspace, updateTenantStatusAction } from "@/core/saas/actions";
import { assertTenantWritable } from "@/core/saas/service";
import { exportTenantBackupAction } from "@/features/backup/actions/backup-actions";

const authMock = vi.mocked(auth);

describe("SaaS commercial controls", () => {
  const tenantId = randomUUID();
  const userId = randomUUID();
  const platformUserId = randomUUID();

  beforeAll(async () => {
    await prisma.tenant.create({ data: { id: tenantId, legalName: "SaaS Test", displayName: "SaaS Test", slug: `saas-${tenantId.slice(0, 8)}` } });
    await prisma.user.create({ data: { id: userId, name: "SaaS Owner", email: `saas-owner-${userId}@test.local`, passwordHash: "test", permissions: { settings: true, stock: true } } });
    await prisma.user.create({ data: { id: platformUserId, name: "Platform Admin", email: `platform-${platformUserId}@test.local`, passwordHash: "test", permissions: {}, isPlatformAdmin: true } });
    await prisma.tenantMembership.create({ data: { tenantId, userId, role: "OWNER", roleTemplateKey: "common.owner", permissions: { settings: true, stock: true, backupExport: true }, dataScope: "TENANT", status: "ACTIVE", isDefault: true } });
  });

  afterAll(async () => {
    await prisma.backupLog.deleteMany({ where: { tenantId } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.user.deleteMany({ where: { id: { in: [userId, platformUserId] } } });
    await prisma.$disconnect();
  });

  it("creates a tenant trial and exposes usage limits", async () => {
    authMock.mockResolvedValue({ user: { id: userId, email: `saas-owner-${userId}@test.local`, permissions: { settings: true }, tenantId, tenantRole: "OWNER" } } as never);
    const workspace = await getSubscriptionWorkspace();
    expect(workspace.subscription.plan).toBe("STARTER");
    expect(workspace.subscription.status).toBe("TRIALING");
    expect(workspace.subscription.trialEndsAt).toBeInstanceOf(Date);
    expect(workspace.usage.USERS).toBe(1);
  });

  it("changes plan modules and audits platform actions", async () => {
    authMock.mockResolvedValue({ user: { id: platformUserId, email: `platform-${platformUserId}@test.local`, permissions: {}, tenantId, tenantRole: "OWNER", isPlatformAdmin: true } } as never);
    const changed = await changeTenantPlanAction({ tenantId, plan: "GROWTH" });
    expect(changed.success).toBe(true);
    const modules = await prisma.tenantModule.findMany({ where: { tenantId, enabled: true }, select: { moduleKey: true } });
    expect(modules.map((module) => module.moduleKey)).toContain("manufacturing");
    const audit = await prisma.tenantAuditEvent.findFirst({ where: { tenantId, action: "SUBSCRIPTION_PLAN_CHANGED" } });
    expect(audit?.actorUserId).toBe(platformUserId);
  });

  it("suspends writes without deleting tenant data", async () => {
    authMock.mockResolvedValue({ user: { id: userId, email: `saas-owner-${userId}@test.local`, permissions: { backupExport: true }, tenantId, tenantRole: "OWNER" } } as never);
    const backup = await exportTenantBackupAction({ appName: "SaaS Test", version: "test" });
    expect(backup.success).toBe(true);
    if (backup.success) {
      expect(backup.data.payload).toContain("schemaVersion");
      expect(await prisma.backupLog.count({ where: { tenantId, status: "COMPLETED" } })).toBe(1);
    }

    authMock.mockResolvedValue({ user: { id: platformUserId, email: `platform-${platformUserId}@test.local`, permissions: {}, tenantId, tenantRole: "OWNER", isPlatformAdmin: true } } as never);
    const suspended = await updateTenantStatusAction({ tenantId, status: "SUSPENDED", reason: "Test suspension" });
    expect(suspended.success).toBe(true);
    await expect(assertTenantWritable(tenantId)).rejects.toThrow("read-only");
    expect(await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } })).not.toBeNull();
  });
});
