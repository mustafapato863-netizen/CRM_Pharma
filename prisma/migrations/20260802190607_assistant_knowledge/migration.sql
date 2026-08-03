-- CreateEnum
CREATE TYPE "AssistantQuestionLanguage" AS ENUM ('EN', 'AR');

-- CreateEnum
CREATE TYPE "AssistantQuestionStatus" AS ENUM ('NEW', 'REVIEWING', 'APPROVED', 'IGNORED');

-- CreateEnum
CREATE TYPE "AssistantQuestionSource" AS ENUM ('LOCAL', 'INTERNAL', 'EXTERNAL', 'UNANSWERED');

-- AlterTable
ALTER TABLE "Invoice" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "InvoiceLine" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "parties" RENAME CONSTRAINT "Party_pkey" TO "parties_pkey";

-- CreateTable
CREATE TABLE "AssistantQuestion" (
    "id" UUID NOT NULL,
    "sampleText" VARCHAR(500) NOT NULL,
    "normalizedText" VARCHAR(500) NOT NULL,
    "language" "AssistantQuestionLanguage" NOT NULL,
    "pagePath" VARCHAR(255),
    "occurrenceCount" INTEGER NOT NULL DEFAULT 1,
    "localCount" INTEGER NOT NULL DEFAULT 0,
    "internalCount" INTEGER NOT NULL DEFAULT 0,
    "externalCount" INTEGER NOT NULL DEFAULT 0,
    "unansweredCount" INTEGER NOT NULL DEFAULT 0,
    "source" "AssistantQuestionSource" NOT NULL DEFAULT 'UNANSWERED',
    "status" "AssistantQuestionStatus" NOT NULL DEFAULT 'NEW',
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "knowledgeArticleId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssistantQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssistantQuestionVariant" (
    "id" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "text" VARCHAR(500) NOT NULL,
    "normalizedText" VARCHAR(500) NOT NULL,
    "occurrenceCount" INTEGER NOT NULL DEFAULT 1,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssistantQuestionVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssistantKnowledgeArticle" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(128) NOT NULL,
    "category" VARCHAR(80) NOT NULL DEFAULT 'general',
    "questionAr" VARCHAR(500) NOT NULL,
    "questionEn" VARCHAR(500) NOT NULL,
    "answerAr" TEXT NOT NULL,
    "answerEn" TEXT NOT NULL,
    "keywordsAr" JSONB NOT NULL,
    "keywordsEn" JSONB NOT NULL,
    "actionHref" VARCHAR(255),
    "guideImagePath" VARCHAR(512),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssistantKnowledgeArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssistantFeedback" (
    "id" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "isHelpful" BOOLEAN NOT NULL,
    "comment" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssistantFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AssistantQuestion_status_lastSeenAt_idx" ON "AssistantQuestion"("status", "lastSeenAt");

-- CreateIndex
CREATE INDEX "AssistantQuestion_occurrenceCount_idx" ON "AssistantQuestion"("occurrenceCount");

-- CreateIndex
CREATE INDEX "AssistantQuestion_language_idx" ON "AssistantQuestion"("language");

-- CreateIndex
CREATE INDEX "AssistantQuestion_pagePath_idx" ON "AssistantQuestion"("pagePath");

-- CreateIndex
CREATE UNIQUE INDEX "AssistantQuestion_normalizedText_language_key" ON "AssistantQuestion"("normalizedText", "language");

-- CreateIndex
CREATE INDEX "AssistantQuestionVariant_questionId_occurrenceCount_idx" ON "AssistantQuestionVariant"("questionId", "occurrenceCount");

-- CreateIndex
CREATE UNIQUE INDEX "AssistantQuestionVariant_questionId_normalizedText_key" ON "AssistantQuestionVariant"("questionId", "normalizedText");

-- CreateIndex
CREATE UNIQUE INDEX "AssistantKnowledgeArticle_slug_key" ON "AssistantKnowledgeArticle"("slug");

-- CreateIndex
CREATE INDEX "AssistantKnowledgeArticle_category_isActive_idx" ON "AssistantKnowledgeArticle"("category", "isActive");

-- CreateIndex
CREATE INDEX "AssistantKnowledgeArticle_isActive_updatedAt_idx" ON "AssistantKnowledgeArticle"("isActive", "updatedAt");

-- CreateIndex
CREATE INDEX "AssistantFeedback_questionId_createdAt_idx" ON "AssistantFeedback"("questionId", "createdAt");

-- CreateIndex
CREATE INDEX "AssistantFeedback_isHelpful_idx" ON "AssistantFeedback"("isHelpful");

-- AddForeignKey
ALTER TABLE "AssistantQuestion" ADD CONSTRAINT "AssistantQuestion_knowledgeArticleId_fkey" FOREIGN KEY ("knowledgeArticleId") REFERENCES "AssistantKnowledgeArticle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssistantQuestionVariant" ADD CONSTRAINT "AssistantQuestionVariant_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AssistantQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssistantKnowledgeArticle" ADD CONSTRAINT "AssistantKnowledgeArticle_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssistantFeedback" ADD CONSTRAINT "AssistantFeedback_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "AssistantQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "Party_searchName_idx" RENAME TO "parties_searchName_idx";

-- RenameIndex
ALTER INDEX "Party_type_idx" RENAME TO "parties_type_idx";
