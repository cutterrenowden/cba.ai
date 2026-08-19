// Agent E - adversarial verification of b550642 with REAL semver/auth-7 numbers.
import { authorizePaidExecution, BenchmarkBudget } from "../../src/benchmark/auto/cost-guard";
import { aggregateGroupState } from "../../src/benchmark/run-authorization";
import { readFileSync } from "node:fs";

const PESS = 8.171215892600332;
const base = { implementationUsd: 2.5, evaluatorUsd: 1.43, combinedUsd: 4, maxLiveRuns: 1 };

// S1: admission cannot change any spend number (1000x sweep)
for (const adm of [10, 10_000]) {
  const b = new BenchmarkBudget({ ...base, forecastAdmissionUsd: adm });
  const g = b.authorizeRun(PESS);
  b.settleImplementation(0.61); b.settleEvaluator(0.55);
  console.log(`S1 adm=${adm}: allowed=${g.allowed} ceil=${g.ceilingUsd} spent=${b.spentUsd} remaining=${b.remainingCombinedUsd}`);
}
// S2: impl terminal cap under admission=10
const s2 = new BenchmarkBudget({ ...base, forecastAdmissionUsd: 10 });
s2.authorizeRun(PESS);
const st = s2.settleImplementation(2.51);
console.log(`S2 impl settle 2.51: withinLimit=${st.withinLimit} exhausted=${s2.batchExhausted} evaluatorAllowed=${s2.authorizeEvaluator().allowed}`);
// S3: evaluator terminal cap
const s3 = new BenchmarkBudget({ ...base, forecastAdmissionUsd: 10 });
s3.authorizeRun(PESS); s3.settleImplementation(0.6);
console.log(`S3 eval auth=${s3.authorizeEvaluator().allowed} settle 1.44 within=${s3.settleEvaluator(1.44).withinLimit}`);
// S4: group exposure with REAL auth file + ledger (smoke settled)
const ledger = JSON.parse(readFileSync("results/experiment-ledger.json", "utf8"));
const grp = aggregateGroupState("auth-7-group", ledger);
const worstEval143 = grp.settledUsd + 2.5 + 1.43;
const worstEval150 = grp.settledUsd + 2.5 + 1.5;
console.log(`S4 group settled=$${grp.settledUsd.toFixed(4)} cap=$${grp.capUsd}; worst(eval1.43)=$${worstEval143.toFixed(4)} <=4: ${worstEval143 <= 4}; worst(eval1.50)=$${worstEval150.toFixed(4)} <=4: ${worstEval150 <= 4}`);
// S5: full authorizePaidExecution with the exact retry argv values
const d = authorizePaidExecution({
  mode: "live", runId: "semver--semver-subset-test-expansion--r1",
  estimatedCostUsdPessimistic: PESS, batchSpentUsd: 0, liveRunsAlreadyStarted: 0,
  limits: { ...base, forecastAdmissionUsd: 10 },
  paidBenchmarksEnvValue: "true",
  confirmation: "semver--semver-subset-test-expansion--r1",
  declaredBillingMode: "api_credits", apiKeyPresent: true,
});
console.log(`S5 authorize: ${d.authorized}; refusals=${JSON.stringify(d.refusals)}`);
console.log(`S5 summary: ${d.summary}`);
// S6: absent flag = old behavior (still refuses)
const old = authorizePaidExecution({
  mode: "live", runId: "r", estimatedCostUsdPessimistic: PESS, batchSpentUsd: 0,
  limits: base, paidBenchmarksEnvValue: "true", confirmation: "r",
  declaredBillingMode: "api_credits", apiKeyPresent: true,
});
console.log(`S6 no-flag refusal count=${old.refusals.length} (expect 2: impl-fit + combined-fit)`);
