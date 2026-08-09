import "server-only";

import { AccessScope, TenantRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  normalizePermissionMap,
  requirePermission,
  type PermissionKey,
  type PermissionMap,
} from "@/lib/permissions";
import { assertTenantWritable } from "@/core/saas/service";

export const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";

export type TenantContext = {
  tenantId: string;
  userId: string;
  role: TenantRole;
  branchId: string | null;
  roleTemplateKey: string;
  permissions: PermissionMap;
  dataScope: AccessScope;
};

export async function requireTenantContext(): Promise<TenantContext> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new Error("Unauthorized");

  const requestedTenantId = session.user.tenantId || DEFAULT_TENANT_ID;
  const membership = await prisma.tenantMembership.findFirst({
    where: {
      userId,
      tenantId: requestedTenantId,
      status: "ACTIVE",
      tenant: { status: "ACTIVE" },
    },
    select: {
      tenantId: true,
      role: true,
      branchId: true,
      roleTemplateKey: true,
      permissions: true,
      dataScope: true,
    },
  });

  if (!membership) throw new Error("Tenant membership is required");

  return {
    tenantId: membership.tenantId,
    userId,
    role: membership.role,
    branchId: membership.branchId,
    roleTemplateKey: membership.roleTemplateKey,
    permissions: normalizePermissionMap(membership.permissions),
    dataScope: membership.dataScope,
  };
}

export async function requireTenantPermission(
  permission: Parameters<typeof requirePermission>[1],
): Promise<TenantContext> {
  const context = await requireTenantContext();
  await requirePermission({ user: { permissions: context.permissions } }, permission);
  await assertTenantWritable(context.tenantId);
  return context;
}

export function isTenantAdmin(role: TenantRole) {
  return role === TenantRole.OWNER || role === TenantRole.ADMIN;
}

export function tenantScoped<T extends Record<string, unknown>>(
  tenantId: string,
  where?: T,
) {
  return { ...(where ?? {}), tenantId } as T & { tenantId: string };
}

export function canManageTenant(role: TenantRole) {
  return isTenantAdmin(role) || role === TenantRole.MANAGER;
}

export type TenantPermission = PermissionKey;
