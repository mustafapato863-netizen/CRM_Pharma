import { SYSTEM_FAQ, type FAQItem } from "./system-faq";

export type AssistantLocale = "ar" | "en";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "can",
  "could",
  "do",
  "does",
  "for",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "of",
  "on",
  "or",
  "please",
  "should",
  "the",
  "to",
  "what",
  "why",
  "انا",
  "اريد",
  "ازاي",
  "ايه",
  "اين",
  "الى",
  "انت",
  "انا",
  "بتاع",
  "عايز",
  "عاوزه",
  "عن",
  "في",
  "كيف",
  "ما",
  "ماذا",
  "من",
  "هل",
  "هو",
  "هي",
  "يمكن",
  "على",
]);

export function normalizeAssistantText(value: string, locale: AssistantLocale) {
  let normalized = value.normalize("NFKC").toLowerCase();

  if (locale === "ar") {
    normalized = normalized
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[\u064B-\u065F]/g, "");
  }

  return normalized
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function meaningfulTokens(value: string) {
  return value
    .split(" ")
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function scoreFAQItem(prompt: string, item: FAQItem, locale: AssistantLocale) {
  const question = normalizeAssistantText(
    locale === "ar" ? item.questionAr : item.question,
    locale,
  );
  const keywords = item.keywords[locale].map((keyword) =>
    normalizeAssistantText(keyword, locale),
  );
  const promptTokens = new Set(meaningfulTokens(prompt));
  const questionMatches = meaningfulTokens(question).filter((token) =>
    promptTokens.has(token),
  );
  const keywordMatches = keywords.filter((keyword) => prompt.includes(keyword));

  return keywordMatches.reduce(
    (score, keyword) => score + (keyword.includes(" ") ? 7 : 5),
    Math.min(questionMatches.length, 4),
  );
}

export function findFAQItem(
  prompt: string,
  locale: AssistantLocale,
  items: FAQItem[] = SYSTEM_FAQ,
) {
  const normalizedPrompt = normalizeAssistantText(prompt, locale);
  if (!normalizedPrompt) return null;

  const exactMatch = items.find(
    (item) =>
      normalizeAssistantText(
        locale === "ar" ? item.questionAr : item.question,
        locale,
      ) === normalizedPrompt,
  );
  if (exactMatch) return exactMatch;

  let bestItem: FAQItem | null = null;
  let bestScore = 0;

  for (const item of items) {
    const score = scoreFAQItem(normalizedPrompt, item, locale);
    if (score > bestScore) {
      bestItem = item;
      bestScore = score;
    }
  }

  return bestScore >= 5 ? bestItem : null;
}
