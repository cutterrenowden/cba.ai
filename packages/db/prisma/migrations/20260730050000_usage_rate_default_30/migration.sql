-- Raise the per-minute LLM call default from 10 to 30: a pasted backlog
-- costs 1 normalizer + 1 profiler call per item inside a single request, so
-- 10/min failed any >=10-item backlog wholesale after billing the calls
-- already made. Spend remains separately capped; 30/min still stops runaway
-- loops. Existing rows keep their explicitly provisioned values except rows
-- still sitting on the old un-tuned default, which move to the new default.
ALTER TABLE "UsagePolicy" ALTER COLUMN "ratePerMinute" SET DEFAULT 30;

UPDATE "UsagePolicy" SET "ratePerMinute" = 30 WHERE "ratePerMinute" = 10;
