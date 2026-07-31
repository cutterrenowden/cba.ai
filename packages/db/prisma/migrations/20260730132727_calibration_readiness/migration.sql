-- OutcomeRecord: denormalized companyId is backfilled from the owning
-- AnalysisRun before the NOT NULL constraint lands, so existing rows
-- (all created before this migration) keep their tenant.
ALTER TABLE "OutcomeRecord" ADD COLUMN     "actualAiSpendUsd" DOUBLE PRECISION,
ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "executedPlanId" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'delivered',
ADD COLUMN     "undeliveredPacketIdsJson" JSONB,
ADD COLUMN     "unplannedHours" DOUBLE PRECISION,
ALTER COLUMN "actualQualityScore" DROP NOT NULL,
ALTER COLUMN "deadlineMet" DROP NOT NULL;

UPDATE "OutcomeRecord" o
SET "companyId" = r."companyId"
FROM "AnalysisRun" r
WHERE o."analysisRunId" = r."id";

ALTER TABLE "OutcomeRecord" ALTER COLUMN "companyId" SET NOT NULL;

-- AlterTable
ALTER TABLE "PlanningAnalysis" ADD COLUMN     "engineVersion" TEXT,
ADD COLUMN     "outputHash" TEXT;

-- CreateTable
CREATE TABLE "CalibrationParameter" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "baselineValue" DOUBLE PRECISION NOT NULL,
    "proposedValue" DOUBLE PRECISION NOT NULL,
    "appliedValue" DOUBLE PRECISION,
    "method" TEXT NOT NULL,
    "sampleCount" INTEGER NOT NULL,
    "sourceOutcomeIdsJson" JSONB NOT NULL,
    "evidenceJson" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "version" INTEGER NOT NULL,
    "previousId" TEXT,
    "proposedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "effectiveAt" TIMESTAMP(3),

    CONSTRAINT "CalibrationParameter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CalibrationParameter_companyId_key_status_idx" ON "CalibrationParameter"("companyId", "key", "status");

-- CreateIndex
CREATE INDEX "OutcomeRecord_companyId_createdAt_idx" ON "OutcomeRecord"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "OutcomeRecord_analysisRunId_createdAt_idx" ON "OutcomeRecord"("analysisRunId", "createdAt");

-- AddForeignKey
ALTER TABLE "OutcomeRecord" ADD CONSTRAINT "OutcomeRecord_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalibrationParameter" ADD CONSTRAINT "CalibrationParameter_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalibrationParameter" ADD CONSTRAINT "CalibrationParameter_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
