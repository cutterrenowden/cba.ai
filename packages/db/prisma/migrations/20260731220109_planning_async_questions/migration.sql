-- AlterTable
ALTER TABLE "PlanningAnalysis" ADD COLUMN     "answersJson" JSONB,
ADD COLUMN     "errorJson" JSONB,
ADD COLUMN     "inputFingerprint" TEXT,
ADD COLUMN     "progressJson" JSONB,
ADD COLUMN     "questionsJson" JSONB,
ADD COLUMN     "rawInputJson" JSONB;

-- CreateIndex
CREATE INDEX "PlanningAnalysis_companyId_inputFingerprint_idx" ON "PlanningAnalysis"("companyId", "inputFingerprint");
