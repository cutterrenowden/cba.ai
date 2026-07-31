-- Repair cycle 1 (fresh-verification findings):
-- - actualCost nullable: unknown cost is honest; forced entry invites
--   invented numbers that corrupt cost calibration.
-- - proposedById: the proposer was only recoverable from the audit log.
-- - (companyId, key, version) unique: duplicate versions would corrupt the
--   rollback chain (verifier planted two same-version rows unimpeded).
-- - Partial unique index: at most one OPEN proposal per (company, key) —
--   the application-level findFirst check has a race window with no DB
--   backstop. Partial indexes are not expressible in schema.prisma, so it
--   lives here with a comment on the model.

-- AlterTable
ALTER TABLE "CalibrationParameter" ADD COLUMN     "proposedById" TEXT;

-- AlterTable
ALTER TABLE "OutcomeRecord" ALTER COLUMN "actualCost" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "CalibrationParameter_companyId_key_version_key" ON "CalibrationParameter"("companyId", "key", "version");

-- Partial unique backstop for the check-then-create proposal race.
CREATE UNIQUE INDEX "CalibrationParameter_open_proposal_key" ON "CalibrationParameter"("companyId", "key") WHERE "status" = 'proposed';

-- AddForeignKey
ALTER TABLE "CalibrationParameter" ADD CONSTRAINT "CalibrationParameter_proposedById_fkey" FOREIGN KEY ("proposedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
