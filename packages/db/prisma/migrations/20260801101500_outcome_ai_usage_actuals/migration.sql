-- Recorded ACTUAL AI usage attached to an outcome (contracts
-- AiUsageActuals): workspace/analysis-level aggregates only — tokens,
-- agent-hours, loops, retries, provider spend. Source is manual entry or a
-- synthetic export fixture; there is no live provider tracking. NULL = no
-- actuals recorded (never coerced to an empty object).
ALTER TABLE "OutcomeRecord" ADD COLUMN "aiUsageActualsJson" JSONB;
