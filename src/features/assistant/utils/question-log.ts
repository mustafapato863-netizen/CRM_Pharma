import "server-only";

import {
  AssistantQuestionLanguage,
  AssistantQuestionSource,
  type Prisma,
} from "@prisma/client";
import { normalizeAssistantText, type AssistantLocale } from "../faq/faq-matcher";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";

const MAX_TEXT_LENGTH = 500;

export type AssistantSource = "LOCAL" | "INTERNAL" | "EXTERNAL" | "UNANSWERED";

export type TrackAssistantQuestionInput = {
  text: string;
  locale: AssistantLocale;
  pagePath?: string | null;
  source: AssistantSource;
  increment?: boolean;
};

function redactSensitiveText(value: string) {
  return value
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/gi, "[email]")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, "[phone]")
    .replace(/\b(?:sk-|AIza)[A-Za-z0-9_-]{12,}\b/g, "[secret]")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

function toLanguage(locale: AssistantLocale) {
  return locale === "ar"
    ? AssistantQuestionLanguage.AR
    : AssistantQuestionLanguage.EN;
}

function toPrismaSource(source: AssistantSource) {
  return AssistantQuestionSource[source];
}

function sourceCounter(source: AssistantSource): keyof Pick<
  Prisma.AssistantQuestionUpdateInput,
  "localCount" | "internalCount" | "externalCount" | "unansweredCount"
> {
  switch (source) {
    case "LOCAL":
      return "localCount";
    case "INTERNAL":
      return "internalCount";
    case "EXTERNAL":
      return "externalCount";
    default:
      return "unansweredCount";
  }
}

export async function recordAssistantQuestion(input: TrackAssistantQuestionInput) {
  const { tenantId } = await requireTenantContext();
  const sampleText = redactSensitiveText(input.text);
  const normalizedText = normalizeAssistantText(sampleText, input.locale).slice(
    0,
    MAX_TEXT_LENGTH,
  );

  if (!sampleText || !normalizedText) return null;

  const language = toLanguage(input.locale);
  const source = toPrismaSource(input.source);
  const counter = sourceCounter(input.source);
  const shouldIncrement = input.increment !== false;
  const pagePath = input.pagePath?.startsWith("/")
    ? input.pagePath.slice(0, 255)
    : null;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.assistantQuestion.findUnique({
      where: {
        tenantId_normalizedText_language: { tenantId, normalizedText, language },
      },
    });

    const question = existing
      ? await tx.assistantQuestion.update({
          where: { id: existing.id },
          data: {
            tenantId,
            sampleText,
            pagePath: pagePath ?? existing.pagePath,
            source,
            lastSeenAt: new Date(),
            ...(shouldIncrement
              ? {
                  occurrenceCount: { increment: 1 },
                  [counter]: { increment: 1 },
                }
              : {}),
          },
        })
      : await tx.assistantQuestion.create({
          data: {
            tenantId,
            sampleText,
            normalizedText,
            language,
            pagePath,
            source,
            occurrenceCount: 1,
            localCount: source === AssistantQuestionSource.LOCAL ? 1 : 0,
            internalCount: source === AssistantQuestionSource.INTERNAL ? 1 : 0,
            externalCount: source === AssistantQuestionSource.EXTERNAL ? 1 : 0,
            unansweredCount: source === AssistantQuestionSource.UNANSWERED ? 1 : 0,
          },
        });

    await tx.assistantQuestionVariant.upsert({
      where: {
        questionId_normalizedText: {
          questionId: question.id,
          normalizedText,
        },
      },
      update: {
        text: sampleText,
        lastSeenAt: new Date(),
        ...(shouldIncrement ? { occurrenceCount: { increment: 1 } } : {}),
      },
      create: {
        questionId: question.id,
        text: sampleText,
        normalizedText,
        occurrenceCount: 1,
      },
    });

    return question;
  });
}

function jsonStringList(value: Prisma.JsonValue) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function meaningfulTokens(value: string) {
  return new Set(value.split(" ").filter((token) => token.length > 2));
}

export async function findInternalAssistantAnswer(
  prompt: string,
  locale: AssistantLocale,
) {
  const { tenantId } = await requireTenantContext();
  const normalizedPrompt = normalizeAssistantText(prompt, locale);
  if (!normalizedPrompt) return null;

  const articles = await prisma.assistantKnowledgeArticle.findMany({
    where: { tenantId, isActive: true },
    orderBy: { updatedAt: "desc" },
    take: 250,
  });

  const promptTokens = meaningfulTokens(normalizedPrompt);
  let best: (typeof articles)[number] | null = null;
  let bestScore = 0;

  for (const article of articles) {
    const question = locale === "ar" ? article.questionAr : article.questionEn;
    const keywords = locale === "ar"
      ? jsonStringList(article.keywordsAr)
      : jsonStringList(article.keywordsEn);
    const normalizedQuestion = normalizeAssistantText(question, locale);
    const questionTokens = meaningfulTokens(normalizedQuestion);
    const keywordMatches = keywords.filter((keyword) =>
      normalizedPrompt.includes(normalizeAssistantText(keyword, locale)),
    );
    const tokenMatches = [...questionTokens].filter((token) => promptTokens.has(token));
    let score = Math.min(tokenMatches.length, 5) + keywordMatches.length * 4;

    if (normalizedQuestion === normalizedPrompt) score += 20;
    if (normalizedQuestion && normalizedPrompt.includes(normalizedQuestion)) score += 10;

    if (score > bestScore) {
      best = article;
      bestScore = score;
    }
  }

  if (!best || bestScore < 5) return null;

  return {
    article: best,
    text: locale === "ar" ? best.answerAr : best.answerEn,
  };
}
