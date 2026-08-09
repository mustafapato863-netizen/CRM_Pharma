import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { hasPermission, normalizePermissionMap } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { createPageMetadata } from "@/shared/config/metadata";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { UsersPageClient } from "@/features/users/components/users-page-client";
import {
  findIndustryRoleTemplate,
  type IndustryProfileKey,
} from "@/shared/security/industry-role-templates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users");
  return createPageMetadata(t("title"), t("description"), { pathname: "/users" });
}

function lastActivityFromHistory(createdAt: Date, updatedAt: Date, name: string, t: (key: "updatedSettings" | "createdUser", values?: { name?: string }) => string) {
  if (updatedAt.getTime() > createdAt.getTime()) return t("updatedSettings");
  return t("createdUser", { name });
}

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "users")) return <Unauthorized />;
  const { tenantId } = await requireTenantContext();

  const [tenant, branches, users] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { industryProfile: true },
    }),
    prisma.branch.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: [{ name: "asc" }],
    }),
    prisma.user.findMany({
      where: { memberships: { some: { tenantId } } },
      include: {
        memberships: {
          where: { tenantId },
          take: 1,
          select: {
            role: true,
            roleTemplateKey: true,
            permissions: true,
            dataScope: true,
            branchId: true,
          },
        },
        stockMovements: { select: { id: true } },
        ledgerEntries: { select: { id: true } },
        backupLogs: { select: { id: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
  ]);

  const t = await getTranslations("users");
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const industryProfile = (tenant?.industryProfile ?? "GENERAL") as IndustryProfileKey;
  const rows = users.map((user) => {
    const membership = user.memberships[0];
    const membershipPermissions = normalizePermissionMap(membership?.permissions);
    const permissions = Object.keys(membershipPermissions).length
      ? membershipPermissions
      : normalizePermissionMap(user.permissions);
    const roleTemplate = membership
      ? findIndustryRoleTemplate(industryProfile, membership.roleTemplateKey)
      : null;
    return {
      id: user.id,
      name: user.name ?? user.email,
      email: user.email,
      isActive: user.isActive,
      permissions,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      lastLogin: null,
      activity: lastActivityFromHistory(user.createdAt, user.updatedAt, user.name ?? user.email, t),
      sessionCount: 0,
      roleLabel: roleTemplate?.label[locale] ?? membership?.role ?? t("viewer"),
      membershipRole: membership?.role ?? "VIEWER",
      roleTemplateKey: membership?.roleTemplateKey ?? "general.viewer",
      dataScope: membership?.dataScope ?? "TENANT",
      branchId: membership?.branchId ?? null,
    };
  });

  return (
    <PageShell>
      <AppPageHeader title={t("title")} description={t("description")} />
      <UsersPageClient
        users={rows}
        industryProfile={industryProfile}
        branches={branches}
      />
    </PageShell>
  );
}
