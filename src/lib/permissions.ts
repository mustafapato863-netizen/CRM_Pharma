export const permissionKeys = [
  "dashboard",
  "products",
  "productsCreate",
  "productsEdit",
  "productsDelete",
  "batchView",
  "batchCreate",
  "batchEdit",
  "batchDelete",
  "parties",
  "partiesCreate",
  "partiesEdit",
  "partiesDelete",
  "partiesFinancials",
  "partiesStatement",
  "partiesExport",
  "partiesPrint",
  "stock",
  "stockInView",
  "stockInCreate",
  "stockOutView",
  "stockOutCreate",
  "stockTransferCreate",
  "stockAdjustCreate",
  "stockAdjustApprove",
  "returnsCreate",
  "paymentsCreate",
  "manufacturing",
  "manufacturingCreate",
  "manufacturingApprove",
  "setup",
  "ledger",
  "reports",
  "expiryAlerts",
  "users",
  "settings",
  "backupExport",
] as const;

export type PermissionKey = (typeof permissionKeys)[number];
export type PermissionMap = Partial<Record<PermissionKey, boolean>>;

export type PermissionCheckKey = PermissionKey | "productsView" | "partiesView";

/**
 * Compatibility fallbacks for permission documents created before granular
 * create/edit/delete capabilities were introduced.
 */
const aliases: Partial<Record<PermissionCheckKey, PermissionKey[]>> = {
  productsView: ["products"],
  productsCreate: ["products"],
  productsEdit: ["products"],
  productsDelete: ["products"],
  partiesView: ["parties"],
  partiesCreate: ["parties"],
  partiesEdit: ["parties"],
  partiesDelete: ["parties"],
  partiesFinancials: ["parties", "ledger"],
  partiesStatement: ["parties", "ledger"],
  partiesPrint: ["parties", "ledger", "reports"],
  stockInView: ["stock"],
  stockInCreate: ["stock"],
  stockOutView: ["stock"],
  stockOutCreate: ["stock"],
  stockTransferCreate: ["stockInCreate", "stockOutCreate", "stock"],
  stockAdjustCreate: ["stockInCreate", "stock"],
  stockAdjustApprove: ["stockInCreate", "stock"],
  returnsCreate: ["stock", "ledger"],
  paymentsCreate: ["ledger"],
  manufacturing: ["stock", "products"],
  manufacturingCreate: ["manufacturing", "stock", "products"],
  manufacturingApprove: ["manufacturing", "stock", "products"],
  setup: ["settings"],
};

export function hasPermission(
  permissions: unknown,
  key: PermissionCheckKey,
): boolean {
  if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) {
    return false;
  }

  const map = permissions as Record<string, unknown>;

  // An explicit granular value always wins, including an explicit deny.
  if (Object.prototype.hasOwnProperty.call(map, key)) {
    return Boolean(map[key]);
  }

  const candidateKeys = aliases[key] ?? [key as PermissionKey];
  return candidateKeys.some((candidate) => Boolean(map[candidate]));
}

export function normalizePermissionMap(value: unknown): PermissionMap {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

  return permissionKeys.reduce<PermissionMap>((result, key) => {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = Boolean(source[key]);
    }
    return result;
  }, {});
}

export function isAdminPermissions(permissions: unknown): boolean {
  return hasPermission(permissions, "users") && hasPermission(permissions, "settings");
}

export async function requirePermission(
  session: { user?: { permissions?: unknown } | null } | null,
  key: PermissionCheckKey,
) {
  const permissions = session?.user?.permissions;

  if (!permissions || !hasPermission(permissions, key)) {
    throw new Error("Forbidden");
  }

  return session;
}
