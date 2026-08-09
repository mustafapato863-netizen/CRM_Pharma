import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/features/assistant/utils/local-crm-knowledge", () => ({
  findLocalCrmAnswer: vi.fn(),
}));
vi.mock("@/features/assistant/utils/question-log", () => ({
  findInternalAssistantAnswer: vi.fn(),
  recordAssistantQuestion: vi.fn().mockResolvedValue(null),
}));

import { auth } from "@/lib/auth";
import { findLocalCrmAnswer } from "@/features/assistant/utils/local-crm-knowledge";
import {
  askAssistantAction,
  getAssistantProviderStatusAction,
} from "@/features/assistant/actions/assistant-actions";

const authMock = vi.mocked(auth);
const localAnswerMock = vi.mocked(findLocalCrmAnswer);

describe("assistant provider security boundary", () => {
  beforeEach(() => {
    vi.stubEnv("API_AI_KEY", "");
    localAnswerMock.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("denies provider status to non-administrators", async () => {
    authMock.mockResolvedValue({
      user: { id: "viewer", permissions: { dashboard: true } },
    } as never);

    await expect(getAssistantProviderStatusAction()).resolves.toEqual({
      success: false,
      error: "Forbidden",
    });
  });

  it("returns provider status without the configured secret", async () => {
    vi.stubEnv("API_AI_KEY", "sk-test-secret-value");
    authMock.mockResolvedValue({
      user: { id: "admin", permissions: { users: true, settings: true } },
    } as never);

    const result = await getAssistantProviderStatusAction();
    expect(result).toEqual({
      success: true,
      configured: true,
      provider: "openai",
      localAvailable: true,
    });
    expect(JSON.stringify(result)).not.toContain("sk-test-secret-value");
  });

  it("sanitizes provider failures before returning them to the browser", async () => {
    vi.stubEnv("API_AI_KEY", "sk-test-secret-value");
    authMock.mockResolvedValue({
      user: { id: "admin", tenantId: "tenant-a", permissions: { users: true, settings: true } },
    } as never);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: "Unauthorized secret=provider-response-secret",
      }),
    );

    const result = await askAssistantAction("Explain an unusual workflow", [], { locale: "en" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("external AI provider is unavailable");
      expect(result.error).not.toContain("provider-response-secret");
      expect(result.error).not.toContain("sk-test-secret-value");
    }
  });
});
