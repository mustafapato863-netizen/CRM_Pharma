import { describe, expect, it } from "vitest";
import {
  hasPermission,
  normalizePermissionMap,
  requirePermission,
  type PermissionMap,
  type PermissionKey,
} from "@/lib/permissions";

describe("permission checks", () => {
  it("exports the permission contract from one module", () => {
    const key: PermissionKey = "products";
    const map: PermissionMap = { [key]: true };

    expect(map[key]).toBe(true);
  });

  it("returns false for missing or malformed permissions", () => {
    expect(hasPermission(null, "products")).toBe(false);
    expect(hasPermission({}, "products")).toBe(false);
    expect(hasPermission({ products: "yes" }, "products")).toBe(true);
  });

  it("supports direct permissions and existing aliases", () => {
    expect(hasPermission({ products: true }, "productsView")).toBe(true);
    expect(hasPermission({ stock: true, stockInCreate: true }, "stockInCreate")).toBe(true);
    expect(hasPermission({ stockInCreate: true }, "stockInCreate")).toBe(true);
    expect(hasPermission({ reports: true }, "partiesPrint")).toBe(true);
  });

  it("lets an explicit granular deny override a legacy broad grant", () => {
    expect(hasPermission({ products: true, productsEdit: false }, "productsEdit")).toBe(false);
    expect(hasPermission({ stock: true, stockAdjustApprove: false }, "stockAdjustApprove")).toBe(false);
  });

  it("normalizes only known boolean capabilities", () => {
    expect(normalizePermissionMap({ dashboard: 1, products: false, unknown: true })).toEqual({
      dashboard: true,
      products: false,
    });
  });

  it("requires a session with the requested permission", async () => {
    const session = { user: { permissions: { products: true } } };

    await expect(requirePermission(session, "productsView")).resolves.toBe(session);
    await expect(requirePermission(null, "productsView")).rejects.toThrow("Forbidden");
    await expect(requirePermission({ user: { permissions: {} } }, "productsView")).rejects.toThrow("Forbidden");
  });
});
