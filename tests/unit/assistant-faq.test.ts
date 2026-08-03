import { describe, expect, it } from "vitest";
import { findFAQItem, normalizeAssistantText } from "@/features/assistant/faq/faq-matcher";
import { isAdminPermissions } from "@/lib/permissions";

describe("assistant FAQ matcher", () => {
  it("normalizes Arabic variants before matching", () => {
    expect(normalizeAssistantText("إضافة منتج جديد؟", "ar")).toBe("اضافه منتج جديد");
  });

  it("finds operational answers from natural English questions", () => {
    expect(findFAQItem("How do I receive stock from a supplier?", "en")?.category).toBe(
      "purchases",
    );
    expect(findFAQItem("Why is the product code automatic?", "en")?.category).toBe(
      "products",
    );
  });

  it("finds operational answers from natural Arabic questions", () => {
    expect(findFAQItem("ازاي اعمل نسخة احتياطية؟", "ar")?.category).toBe("backup");
    expect(findFAQItem("عايز اعمل مرتجع بيع", "ar")?.category).toBe("returns");
  });

  it("does not answer unrelated prompts from the offline FAQ", () => {
    expect(findFAQItem("Tell me a joke", "en")).toBeNull();
  });

  it("recognizes only the full administrator permission set", () => {
    expect(
      isAdminPermissions({ users: true, settings: true, backupExport: true }),
    ).toBe(true);
    expect(isAdminPermissions({ users: true, settings: true })).toBe(true);
    expect(isAdminPermissions({ users: true })).toBe(false);
  });
});
