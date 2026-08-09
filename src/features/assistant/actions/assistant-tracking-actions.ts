"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import { recordAssistantQuestion } from "../utils/question-log";
import { logError } from "@/shared/lib/logger";

export async function trackAssistantQuestionAction(input: {
  text: string;
  locale: "ar" | "en";
  pagePath?: string | null;
  source: "LOCAL";
}) {
  const session = await auth();
  if (!session?.user) return { success: false } as const;

  try {
    const question = await recordAssistantQuestion({
      ...input,
      source: "LOCAL",
    });
    return { success: true, questionId: question?.id ?? null } as const;
  } catch (error) {
    logError("assistant.question_tracking_failed", error);
    return { success: false } as const;
  }
}

export async function submitAssistantFeedbackAction(input: {
  questionId: string;
  isHelpful: boolean;
  comment?: string;
}) {
  const session = await auth();
  if (!session?.user) return { success: false } as const;

  try {
    const { tenantId } = await requireTenantContext();
    const question = await prisma.assistantQuestion.findFirst({
      where: { id: input.questionId, tenantId },
      select: { id: true },
    });
    if (!question) return { success: false } as const;

    await prisma.assistantFeedback.create({
      data: {
        tenantId,
        questionId: input.questionId,
        isHelpful: input.isHelpful,
        comment: input.comment?.trim().slice(0, 500) || null,
      },
    });
    return { success: true } as const;
  } catch (error) {
    logError("assistant.feedback_submission_failed", error);
    return { success: false } as const;
  }
}
