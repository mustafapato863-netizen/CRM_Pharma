import "server-only";

import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";

export async function getAssistantInsights() {
  const { tenantId } = await requireTenantContext();
  const [questions, totalQuestions, newQuestions, unansweredQuestions, approvedArticles, feedback] =
    await Promise.all([
      prisma.assistantQuestion.findMany({
        where: { tenantId },
        orderBy: [{ occurrenceCount: "desc" }, { lastSeenAt: "desc" }],
        take: 100,
        include: {
          variants: {
            orderBy: { occurrenceCount: "desc" },
            take: 6,
          },
          _count: { select: { feedback: true } },
          knowledgeArticle: {
            select: {
              id: true,
              questionAr: true,
              questionEn: true,
              answerAr: true,
              answerEn: true,
              category: true,
              keywordsAr: true,
              keywordsEn: true,
              actionHref: true,
              guideImagePath: true,
              version: true,
            },
          },
        },
      }),
      prisma.assistantQuestion.count({ where: { tenantId } }),
      prisma.assistantQuestion.count({ where: { tenantId, status: "NEW" } }),
      prisma.assistantQuestion.count({
        where: { tenantId, unansweredCount: { gt: 0 }, status: { not: "APPROVED" } },
      }),
      prisma.assistantKnowledgeArticle.count({ where: { tenantId, isActive: true } }),
      prisma.assistantFeedback.groupBy({
        by: ["isHelpful"],
        where: { tenantId },
        _count: { _all: true },
      }),
    ]);

  const helpfulFeedback = feedback.find((item) => item.isHelpful)?._count._all ?? 0;
  const unhelpfulFeedback = feedback.find((item) => !item.isHelpful)?._count._all ?? 0;

  return {
    metrics: {
      totalQuestions,
      newQuestions,
      unansweredQuestions,
      approvedArticles,
      helpfulFeedback,
      unhelpfulFeedback,
    },
    questions: questions.map((question) => ({
      id: question.id,
      sampleText: question.sampleText,
      language: question.language,
      pagePath: question.pagePath,
      occurrenceCount: question.occurrenceCount,
      localCount: question.localCount,
      internalCount: question.internalCount,
      externalCount: question.externalCount,
      unansweredCount: question.unansweredCount,
      source: question.source,
      status: question.status,
      firstSeenAt: question.firstSeenAt.toISOString(),
      lastSeenAt: question.lastSeenAt.toISOString(),
      feedbackCount: question._count.feedback,
      knowledgeArticle: question.knowledgeArticle,
      variants: question.variants.map((variant) => ({
        id: variant.id,
        text: variant.text,
        occurrenceCount: variant.occurrenceCount,
      })),
    })),
  };
}

export type AssistantInsightsData = Awaited<ReturnType<typeof getAssistantInsights>>;
