export type PermissionKey =
  | "dashboard"
  | "products"
  | "batchView"
  | "batchCreate"
  | "batchEdit"
  | "batchDelete"
  | "parties"
  | "partiesFinancials"
  | "partiesStatement"
  | "partiesExport"
  | "partiesPrint"
  | "stock"
  | "stockInView"
  | "stockInCreate"
  | "stockOutView"
  | "stockOutCreate"
  | "stockTransferCreate"
  | "stockAdjustCreate"
  | "stockAdjustApprove"
  | "returnsCreate"
  | "paymentsCreate"
  | "manufacturing"
  | "manufacturingCreate"
  | "manufacturingApprove"
  | "setup"
  | "ledger"
  | "reports"
  | "expiryAlerts"
  | "users"
  | "settings"
  | "backupExport";

export type PermissionMap = Partial<Record<PermissionKey, boolean>>;

type PermissionCheckKey =
  | PermissionKey
  | "productsView"
  | "productsCreate"
  | "productsEdit"
  | "productsDelete"
  | "batchView"
  | "batchCreate"
  | "batchEdit"
  | "batchDelete"
  | "partiesView"
  | "partiesCreate"
  | "partiesEdit"
  | "partiesDelete"
  | "partiesFinancials"
  | "partiesStatement"
  | "partiesExport"
  | "partiesPrint"
  | "stockInView"
  | "stockInCreate"
  | "stockOutView"
  | "stockOutCreate"
  | "stockTransferCreate"
  | "stockAdjustCreate"
  | "stockAdjustApprove"
  | "returnsCreate"
  | "paymentsCreate"
  | "manufacturing"
  | "manufacturingCreate"
  | "manufacturingApprove"
  | "setup";

const aliases: Record<string, PermissionKey[]> = {
  productsView: ["products"],
  productsCreate: ["products"],
  productsEdit: ["products"],
  productsDelete: ["products"],
  batchView: ["batchView"],
  batchCreate: ["batchCreate"],
  batchEdit: ["batchEdit"],
  batchDelete: ["batchDelete"],
  partiesView: ["parties"],
  partiesCreate: ["parties"],
  partiesEdit: ["parties"],
  partiesDelete: ["parties"],
  partiesFinancials: ["parties", "ledger"],
  partiesStatement: ["parties", "ledger"],
  partiesExport: ["partiesExport"],
  partiesPrint: ["parties", "ledger", "reports"],
  stockInView: ["stock", "stockInView"],
  stockInCreate: ["stock", "stockInCreate"],
  stockOutView: ["stock", "stockOutView"],
  stockOutCreate: ["stock", "stockOutCreate"],
  stockTransferCreate: ["stock", "stockInCreate", "stockOutCreate"],
  stockAdjustCreate: ["stock", "stockInCreate"],
  stockAdjustApprove: ["stock", "stockInCreate"],
  returnsCreate: ["stock", "ledger"],
  paymentsCreate: ["ledger"],
  manufacturing: ["stock", "products"],
  manufacturingCreate: ["stock", "products"],
  manufacturingApprove: ["stock", "products"],
  setup: ["settings"],
  backupExport: ["backupExport"],
};

export function hasPermission(
  permissions: unknown,
  key: PermissionCheckKey
): boolean {
  if (!permissions || typeof permissions !== "object") return false;

  const map = permissions as PermissionMap;
  const candidateKeys = aliases[key] ?? [key as PermissionKey];

  return candidateKeys.some((candidate) => Boolean(map[candidate]));
}

export function isAdminPermissions(permissions: unknown): boolean {
  // User management plus system settings identifies an administrator.
  // Backup access remains a separate capability and is not required for AI settings.
  return (
    hasPermission(permissions, "users") &&
    hasPermission(permissions, "settings")
  );
}

export async function requirePermission(
  session: { user?: { permissions?: unknown } | null } | null,
  key: PermissionCheckKey
) {
  const permissions = session?.user?.permissions;

  if (!permissions || !hasPermission(permissions, key)) {
    throw new Error("Forbidden");
  }

  return session;
}
