"use server";

import { ASSISTANT_SYSTEM_PROMPT } from "../faq/system-summary";
import {
  findInternalAssistantAnswer,
  recordAssistantQuestion,
} from "../utils/question-log";

export type AssistantMessageInput = {
  sender: "user" | "bot";
  text: string;
};

type AssistantContext = {
  locale?: "ar" | "en";
  pagePath?: string | null;
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Assistant request failed.";
}

async function trackQuestion(
  prompt: string,
  context: AssistantContext,
  source: "INTERNAL" | "EXTERNAL" | "UNANSWERED",
) {
  try {
    await recordAssistantQuestion({
      text: prompt,
      locale: context.locale ?? "en",
      pagePath: context.pagePath,
      source,
    });
  } catch (error) {
    console.error("Assistant question tracking failed:", error);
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
    console.error("Internal assistant lookup failed:", error);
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
            { role: "system", content: ASSISTANT_SYSTEM_PROMPT },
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
              { text: ASSISTANT_SYSTEM_PROMPT },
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
    console.error("Assistant API Error:", error);
    await trackQuestion(cleanPrompt, context, "UNANSWERED");
    return {
      success: false,
      source: "UNANSWERED" as const,
      error: errorMessage(error),
    };
  }
}
