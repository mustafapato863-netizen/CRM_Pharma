import { describe, expect, it, vi } from "vitest";

// @ts-expect-error Vitest runtime supports the virtual mock option.
vi.mock("server-only", () => ({}), { virtual: true });

import { detectIntent } from "@/features/assistant/utils/local-crm-knowledge";

describe("local CRM assistant intent routing", () => {
  it("routes live product stock questions separately from how-to questions", () => {
    expect(detectIntent("How much stock do we have for Panadol?", "en")).toBe("productStock");
    expect(detectIntent("How do I add a new product?", "en")).toBeNull();
  });

  it("routes operational Arabic questions", () => {
    expect(detectIntent("كمية المخزون المتاحة للمنتج", "ar")).toBe("productStock");
    expect(detectIntent("ما هي المنتجات منتهية الصلاحية؟", "ar")).toBe("expiry");
  });

  it("routes finance, movement, and summary questions", () => {
    expect(detectIntent("What is the customer balance?", "en")).toBe("partyBalance");
    expect(detectIntent("Show recent stock movements", "en")).toBe("movements");
    expect(detectIntent("Give me a dashboard summary", "en")).toBe("dashboard");
  });
});
