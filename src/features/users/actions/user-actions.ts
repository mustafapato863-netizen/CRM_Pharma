"use server";

import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { assertTenantLimit, assertTenantWritable, recordAuditEvent, recordUsageEvent } from "@/core/saas/service";
import { requireTenantContext } from "@/lib/tenant-context";

function normalizePermissions(formData: FormData) {
  const permissions = [
    "dashboard",
    "products",
    "batchView",
    "batchCreate",
    "batchEdit",
    "batchDelete",
    "parties",
    "partiesExport",
    "stockInView",
    "stockInCreate",
    "stockOutView",
    "stockOutCreate",
    "stock",
    "ledger",
    "reports",
    "expiryAlerts",
    "users",
    "settings",
    "backupExport",
  ] as const;

  return permissions.reduce<Record<string, boolean>>((acc, key) => {
    acc[key] = formData.get(key) === "on";
    return acc;
  }, {});
}

async function ensureUsersAccess() {
  const session = await auth();
  await requirePermission(session, "users");
  const tenant = await requireTenantContext();
  await assertTenantWritable(tenant.tenantId);
  return { session, tenant };
}

export async function createUserAction(_: unknown, formData: FormData) {
  const { tenant } = await ensureUsersAccess();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const isActive = formData.get("isActive") === "on";

  if (!name || !email || !password) return { error: "Name, email, and password are required." };

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await assertTenantLimit(tenant.tenantId, "USERS", 1, tx);
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          permissions: normalizePermissions(formData) as unknown as Prisma.InputJsonValue,
          isActive,
        },
      });
      await tx.tenantMembership.create({ data: { tenantId: tenant.tenantId, userId: user.id, role: "OPERATOR", status: isActive ? "ACTIVE" : "INVITED", isDefault: true } });
      await recordUsageEvent({ tenantId: tenant.tenantId, metric: "USERS", eventType: "USER_CREATED" }, tx);
      await recordAuditEvent({ tenantId: tenant.tenantId, actorUserId: tenant.userId, action: "USER_CREATED", resourceType: "User", resourceId: user.id }, tx);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Email must be unique." };
    }
    throw error;
  }

  revalidatePath("/users");
  return { success: true };
}

export async function updateUserAction(_: unknown, formData: FormData) {
  const { tenant } = await ensureUsersAccess();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const isActive = formData.get("isActive") === "on";

  if (!id) return { error: "User id is required." };
  if (!name || !email) return { error: "Name and email are required." };

  const data: Record<string, unknown> = {
    name,
    email,
    permissions: normalizePermissions(formData) as unknown as Prisma.InputJsonValue,
    isActive,
  };

  if (password.trim()) {
    data.passwordHash = await bcrypt.hash(password, 10);
  }

  try {
    const membership = await prisma.tenantMembership.findFirst({ where: { tenantId: tenant.tenantId, userId: id } });
    if (!membership) return { error: "User does not belong to this workspace." };
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data });
      await recordAuditEvent({ tenantId: tenant.tenantId, actorUserId: tenant.userId, action: "USER_UPDATED", resourceType: "User", resourceId: id }, tx);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Email must be unique." };
    }
    throw error;
  }

  revalidatePath("/users");
  revalidatePath(`/users?selected=${id}`);
  return { success: true };
}

export async function deactivateUserAction(formData: FormData) {
  const { tenant } = await ensureUsersAccess();
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "User id is required." };

  const membership = await prisma.tenantMembership.findFirst({ where: { tenantId: tenant.tenantId, userId: id } });
  if (!membership) return { error: "User does not belong to this workspace." };
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { isActive: false } });
    await tx.tenantMembership.update({ where: { id: membership.id }, data: { status: "SUSPENDED" } });
    await recordAuditEvent({ tenantId: tenant.tenantId, actorUserId: tenant.userId, action: "USER_DEACTIVATED", resourceType: "User", resourceId: id }, tx);
  });

  revalidatePath("/users");
  return { success: true };
}
