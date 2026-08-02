import { describe, expect, it } from "vitest";

describe("integration test infrastructure", () => {
  it("starts with a test environment", () => {
    expect(process.env.NODE_ENV).toBe("test");
  });
});
