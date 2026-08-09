"use server";

import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { permissionKeys, type PermissionMap } from "@/lib/permissions";
import { isTenantAdmin, requireTenantContext } from "@/lib/tenant-context";
import {
  findIndustryRoleTemplate,
  type AccessScopeKey,
  type IndustryProfileKey,
} from "@/shared/security/industry-role-templates";
import {
  assertTenantLimit,
  assertTenantWritable,
  recordAuditEvent,
  recordUsageEvent,
} from "@/core/saas/service";

function permissionsFromForm(formData: FormData): PermissionMap {
  return permissionKeys.reduce<PermissionMap>((result, key) => {
    result[key] = formData.get(key) === "on";
    return result;
  }, {});
}

async function ensureUsersAccess() {
  const tenant = await requireTenantContext();
  if (!isTenantAdmin(tenant.role) || !tenant.permissions.users) {
    throw new Error("Forbidden");
  }

  await assertTenantWritable(tenant.tenantId);
  const tenantRecord = await prisma.tenant.findUnique({
    where: { id: tenant.tenantId },
    select: { industryProfile: true },
  });
  if (!tenantRecord) throw new Error("Tenant not found");

  return { tenant, industry: tenantRecord.industryProfile as IndustryProfileKey };
}

async function assignmentFromForm(
  formData: FormData,
  tenantId: string,
  industry: IndustryProfileKey,
) {
  const roleTemplateKey = String(formData.get("roleTemplateKey") ?? "").trim();
  const roleTemplate = findIndustryRoleTemplate(industry, roleTemplateKey);
  if (!roleTemplate) return { error: "Choose a role designed for this industry." } as const;

  const requestedScope = String(formData.get("dataScope") ?? roleTemplate.defaultScope);
  const dataScope: AccessScopeKey = requestedScope === "BRANCH" ? "BRANCH" : "TENANT";
  const requestedBranchId = String(formData.get("branchId") ?? "").trim() || null;

  let branchId: string | null = null;
  if (dataScope === "BRANCH") {
    if (!requestedBranchId) return { error: "Choose a branch for branch-scoped access." } as const;
    const branch = await prisma.branch.findFirst({
      where: { id: requestedBranchId, tenantId, isActive: true },
      select: { id: true },
    });
    if (!branch) return { error: "The selected branch is not available in this workspace." } as const;
    branchId = branch.id;
  }

  const hasExplicitOverrides = permissionKeys.some((key) => formData.has(key));
  const permissions = hasExplicitOverrides
    ? permissionsFromForm(formData)
    : roleTemplate.permissions;

  return {
    role: roleTemplate.role,
    roleTemplateKey: roleTemplate.key,
    dataScope,
    branchId,
    permissions,
  } as const;
}

export async function createUserAction(_: unknown, formData: FormData) {
  const { tenant, industry } = await ensureUsersAccess();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const isActive = formData.get("isActive") === "on";
  if (!name || !email || !password) {
    return { error: "Name, email, and password are required." };
  }

  const assignment = await assignmentFromForm(formData, tenant.tenantId, industry);
  if ("error" in assignment) return assignment;
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await assertTenantLimit(tenant.tenantId, "USERS", 1, tx);
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          // Compatibility snapshot. Runtime authorization is membership-scoped.
          permissions: assignment.permissions as Prisma.InputJsonValue,
          isActive,
        },
      });
      await tx.tenantMembership.create({
        data: {
          tenantId: tenant.tenantId,
          userId: user.id,
          role: assignment.role,
          roleTemplateKey: assignment.roleTemplateKey,
          permissions: assignment.permissions as Prisma.InputJsonValue,
          dataScope: assignment.dataScope,
          branchId: assignment.branchId,
          status: isActive ? "ACTIVE" : "INVITED",
          isDefault: true,
        },
      });
      await recordUsageEvent(
        { tenantId: tenant.tenantId, metric: "USERS", eventType: "USER_CREATED" },
        tx,
      );
      await recordAuditEvent(
        {
          tenantId: tenant.tenantId,
          actorUserId: tenant.userId,
          action: "USER_CREATED",
          resourceType: "User",
          resourceId: user.id,
          metadata: {
            roleTemplateKey: assignment.roleTemplateKey,
            dataScope: assignment.dataScope,
            branchId: assignment.branchId,
          },
        },
        tx,
      );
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
  const { tenant, industry } = await ensureUsersAccess();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const updateAccess = formData.get("updateAccess") === "true";
  if (!id) return { error: "User id is required." };
  if (!name || !email) return { error: "Name and email are required." };

  const membership = await prisma.tenantMembership.findFirst({
    where: { tenantId: tenant.tenantId, userId: id },
    include: { user: { select: { isActive: true } } },
  });
  if (!membership) return { error: "User does not belong to this workspace." };
  if (updateAccess && membership.role === "OWNER") {
    return { error: "The workspace owner role cannot be changed here." };
  }

  const assignment = updateAccess
    ? await assignmentFromForm(formData, tenant.tenantId, industry)
    : null;
  if (assignment && "error" in assignment) return assignment;

  const userData: Prisma.UserUpdateInput = {
    name,
    email,
    isActive: formData.has("isActive")
      ? formData.get("isActive") === "on"
      : membership.user.isActive,
  };
  if (password.trim()) userData.passwordHash = await bcrypt.hash(password, 10);
  if (assignment) userData.permissions = assignment.permissions as Prisma.InputJsonValue;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: userData });
      if (assignment) {
        await tx.tenantMembership.update({
          where: { id: membership.id },
          data: {
            role: assignment.role,
            roleTemplateKey: assignment.roleTemplateKey,
            permissions: assignment.permissions as Prisma.InputJsonValue,
            dataScope: assignment.dataScope,
            branchId: assignment.branchId,
            status: userData.isActive === false ? "SUSPENDED" : "ACTIVE",
          },
        });
      }
      await recordAuditEvent(
        {
          tenantId: tenant.tenantId,
          actorUserId: tenant.userId,
          action: "USER_UPDATED",
          resourceType: "User",
          resourceId: id,
          metadata: assignment
            ? {
                roleTemplateKey: assignment.roleTemplateKey,
                dataScope: assignment.dataScope,
                branchId: assignment.branchId,
              }
            : { profileOnly: true },
        },
        tx,
      );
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
  if (id === tenant.userId) return { error: "You cannot deactivate your own account." };

  const membership = await prisma.tenantMembership.findFirst({
    where: { tenantId: tenant.tenantId, userId: id },
  });
  if (!membership) return { error: "User does not belong to this workspace." };
  if (membership.role === "OWNER") return { error: "The workspace owner cannot be deactivated." };

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { isActive: false } });
    await tx.tenantMembership.update({
      where: { id: membership.id },
      data: { status: "SUSPENDED" },
    });
    await recordAuditEvent(
      {
        tenantId: tenant.tenantId,
        actorUserId: tenant.userId,
        action: "USER_DEACTIVATED",
        resourceType: "User",
        resourceId: id,
      },
      tx,
    );
  });

  revalidatePath("/users");
  return { success: true };
}
