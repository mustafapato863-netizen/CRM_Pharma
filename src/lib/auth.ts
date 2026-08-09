import { getServerSession } from "next-auth";
import authOptions from "../../auth";
import { normalizePermissionMap } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function auth() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const tenantId = session?.user?.tenantId;

  if (!session?.user || !userId || !tenantId) return session;

  const membership = await prisma.tenantMembership.findFirst({
    where: {
      userId,
      tenantId,
      status: "ACTIVE",
      tenant: { status: "ACTIVE" },
    },
    select: {
      role: true,
      roleTemplateKey: true,
      permissions: true,
      dataScope: true,
      branchId: true,
      tenant: { select: { industryProfile: true } },
    },
  });

  if (!membership) return session;

  const membershipPermissions = normalizePermissionMap(membership.permissions);
  session.user.permissions = Object.keys(membershipPermissions).length
    ? membershipPermissions
    : normalizePermissionMap(session.user.permissions);
  session.user.tenantRole = membership.role;
  session.user.roleTemplateKey = membership.roleTemplateKey;
  session.user.dataScope = membership.dataScope;
  session.user.branchId = membership.branchId;
  session.user.industryProfile = membership.tenant.industryProfile;

  return session;
}
