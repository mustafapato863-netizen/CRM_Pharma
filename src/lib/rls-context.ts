import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { PermissionMap } from "@/lib/permissions";
import type { AccessScopeKey } from "@/shared/security/industry-role-templates";

export type DatabaseAccessContext = {
  tenantId: string;
  actorId: string;
  branchId: string | null;
  dataScope: AccessScopeKey;
  permissions: PermissionMap;
};

/**
 * Runs tenant-owned data access inside one transaction with PostgreSQL RLS
 * settings scoped through SET LOCAL. This is the migration boundary for a
 * least-privileged runtime database role; context never leaks to the pool.
 */
export async function withTenantRlsContext<T>(
  context: DatabaseAccessContext,
  callback: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const serializedPermissions = JSON.stringify(context.permissions ?? {});

    await tx.$queryRaw`
      SELECT app.set_rls_context(
        CAST(${context.tenantId} AS uuid),
        CAST(${context.actorId} AS uuid),
        CAST(${context.branchId} AS uuid),
        ${context.dataScope},
        CAST(${serializedPermissions} AS jsonb)
      )
    `;

    return callback(tx);
  });
}
