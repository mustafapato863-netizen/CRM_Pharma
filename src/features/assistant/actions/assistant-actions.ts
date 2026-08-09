"use server";

import { auth } from "@/lib/auth";
import { isAdminPermissions } from "@/lib/permissions";
import { ASSISTANT_SYSTEM_PROMPT } from "../faq/system-summary";
import {
  findInternalAssistantAnswer,
  recordAssistantQuestion,
} from "../utils/question-log";
import { findLocalCrmAnswer } from "../utils/local-crm-knowledge";
import { logError } from "@/shared/lib/logger";

export type AssistantMessageInput = {
  sender: "user" | "bot";
  text: string;
};

type AssistantContext = {
  locale?: "ar" | "en";
  pagePath?: string | null;
};

const SAFE_EXTERNAL_ERROR =
  "The external AI provider is unavailable. Please try a verified FAQ or a local CRM question.";

export type AssistantProviderStatus = {
  configured: boolean;
  provider: "openai" | "gemini" | "local";
  localAvailable: true;
};

/** Return provider health without returning credentials or provider payloads. */
export async function getAssistantProviderStatusAction() {
  const session = await auth();
  if (!session?.user || !isAdminPermissions(session.user.permissions)) {
    return { success: false, error: "Forbidden" } as const;
  }

  const configured = Boolean(process.env.API_AI_KEY?.trim());
  const provider: AssistantProviderStatus["provider"] = configured
    ? process.env.API_AI_KEY?.trim().startsWith("sk-")
      ? "openai"
      : "gemini"
    : "local";

  return {
    success: true,
    configured,
    provider,
    localAvailable: true,
  } as const;
}

async function trackQuestion(
  prompt: string,
  context: AssistantContext,
  source: "LOCAL" | "INTERNAL" | "EXTERNAL" | "UNANSWERED",
) {
  try {
    await recordAssistantQuestion({
      text: prompt,
      locale: context.locale ?? "en",
      pagePath: context.pagePath,
      source,
    });
  } catch (error) {
    logError("assistant.question_tracking_failed", error);
  }
}

export async function askAssistantAction(
  prompt: string,
  history: AssistantMessageInput[],
  context: AssistantContext = {},
) {
  const cleanPrompt = prompt.trim().slice(0, 2000);
  if (!cleanPrompt) {
    return { success: false, error: "Please enter a question." } as const;
  }

  try {
    const localAnswer = await findLocalCrmAnswer(
      cleanPrompt,
      context.locale ?? "en",
    );

    if (localAnswer) {
      await trackQuestion(cleanPrompt, context, "LOCAL");
      return {
        success: true,
        text: localAnswer.text,
        source: "LOCAL" as const,
      };
    }

    const internalAnswer = await findInternalAssistantAnswer(
      cleanPrompt,
      context.locale ?? "en",
    );

    if (internalAnswer) {
      await trackQuestion(cleanPrompt, context, "INTERNAL");
      return {
        success: true,
        text: internalAnswer.text,
        source: "INTERNAL" as const,
      };
    }
  } catch (error) {
    // A retrieval failure must not prevent the configured provider from replying.
    logError("assistant.internal_lookup_failed", error);
  }

  const apiKey = process.env.API_AI_KEY;
  if (!apiKey) {
    await trackQuestion(cleanPrompt, context, "UNANSWERED");
    return {
      success: false,
      source: "UNANSWERED" as const,
      error:
        "The server AI key is not configured. Use a verified FAQ or ask an administrator to configure it.",
    };
  }

  try {
    const isOpenAI = apiKey.startsWith("sk-");

    if (isOpenAI) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `${ASSISTANT_SYSTEM_PROMPT}\nCURRENT PAGE: ${context.pagePath ?? "/dashboard"}`,
            },
            ...history.map((message) => ({
              role: message.sender === "user" ? "user" : "assistant",
              content: message.text,
            })),
            { role: "user", content: cleanPrompt },
          ],
          temperature: 0.3,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content || "";
      await trackQuestion(cleanPrompt, context, "EXTERNAL");
      return { success: true, text, source: "EXTERNAL" as const };
    }

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      `gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${ASSISTANT_SYSTEM_PROMPT}\nCURRENT PAGE: ${context.pagePath ?? "/dashboard"}` },
              {
                text: `Previous conversation history:\n${history
                  .map((message) => `${message.sender}: ${message.text}`)
                  .join("\n")}`,
              },
              { text: `User Question: ${cleanPrompt}` },
            ],
          },
        ],
        generationConfig: { temperature: 0.3 },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    await trackQuestion(cleanPrompt, context, "EXTERNAL");
    return { success: true, text, source: "EXTERNAL" as const };
  } catch (error: unknown) {
    logError("assistant.external_provider_failed", error);
    await trackQuestion(cleanPrompt, context, "UNANSWERED");
    return {
      success: false,
      source: "UNANSWERED" as const,
      error: SAFE_EXTERNAL_ERROR,
    };
  }
}
