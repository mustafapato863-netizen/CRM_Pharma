"use server";

import { AssistantQuestionStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { isAdminPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";

type QuestionStatus = "NEW" | "REVIEWING" | "APPROVED" | "IGNORED";

async function requireAssistantAdmin() {
  const session = await auth();
  if (!session?.user || !isAdminPermissions(session.user.permissions)) {
    throw new Error("Forbidden");
  }
  const tenant = await requireTenantContext();
  return { reviewerId: session.user.id, tenantId: tenant.tenantId };
}

function cleanText(value: string, maxLength: number) {
  return value.trim().slice(0, maxLength);
}

export async function updateAssistantQuestionStatusAction(
  questionId: string,
  status: QuestionStatus,
) {
  const { tenantId } = await requireAssistantAdmin();

  if (!Object.keys(AssistantQuestionStatus).includes(status)) {
    throw new Error("Invalid question status");
  }

  const updated = await prisma.assistantQuestion.updateMany({
    where: { id: questionId, tenantId },
    data: { status: AssistantQuestionStatus[status] },
  });
  if (updated.count !== 1) throw new Error("Question not found");
  revalidatePath("/assistant-insights");
  return { success: true } as const;
}

export async function approveAssistantQuestionAction(input: {
  questionId: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category: string;
  keywordsAr: string[];
  keywordsEn: string[];
  actionHref?: string;
  guideImagePath?: string;
}) {
  const { reviewerId, tenantId } = await requireAssistantAdmin();

  const questionAr = cleanText(input.questionAr, 500);
  const questionEn = cleanText(input.questionEn, 500);
  const answerAr = cleanText(input.answerAr, 10000);
  const answerEn = cleanText(input.answerEn, 10000);
  const category = cleanText(input.category || "general", 80) || "general";

  if (!questionAr || !questionEn || !answerAr || !answerEn) {
    throw new Error("Arabic and English questions and answers are required");
  }

  const keywordsAr = input.keywordsAr
    .map((keyword) => cleanText(keyword, 80))
    .filter(Boolean)
    .slice(0, 30);
  const keywordsEn = input.keywordsEn
    .map((keyword) => cleanText(keyword, 80))
    .filter(Boolean)
    .slice(0, 30);

  await prisma.$transaction(async (tx) => {
    const question = await tx.assistantQuestion.findFirst({
      where: { id: input.questionId, tenantId },
    });
    if (!question) throw new Error("Question not found");

    const articleData = {
      category,
      questionAr,
      questionEn,
      answerAr,
      answerEn,
      keywordsAr,
      keywordsEn,
      actionHref: cleanText(input.actionHref ?? "", 255) || null,
      guideImagePath: cleanText(input.guideImagePath ?? "", 512) || null,
      isActive: true,
      version: { increment: 1 },
      reviewedById: reviewerId,
      reviewedAt: new Date(),
    };

    let article;
    if (question.knowledgeArticleId) {
      const existingArticle = await tx.assistantKnowledgeArticle.findFirst({
        where: { id: question.knowledgeArticleId, tenantId },
        select: { id: true },
      });
      if (!existingArticle) throw new Error("Knowledge article not found");
      article = await tx.assistantKnowledgeArticle.update({
        where: { id: existingArticle.id },
        data: articleData,
      });
    } else {
      article = await tx.assistantKnowledgeArticle.create({
        data: {
          tenantId,
          slug: `assistant-${question.id}`,
          ...articleData,
          version: 1,
        },
      });
    }

    await tx.assistantQuestion.update({
      where: { id: question.id },
      data: {
        status: AssistantQuestionStatus.APPROVED,
        knowledgeArticleId: article.id,
      },
    });
  });

  revalidatePath("/assistant-insights");
  return { success: true } as const;
}
