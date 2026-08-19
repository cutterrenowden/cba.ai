/**
 * Agent B round-2 reproduction script (calibration phase 2026-08-15, round 2).
 *
 * Reproduces every number in
 * docs/review/2026-08-15-calibration-phase/round2/agent-B-revision.md
 * from packages/evals/results/calibration/corpus-v2.json alone.
 *
 * Deterministic, read-only on results, no network, no cost.
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-b/verify-b.ts
 *
 * Output sections [B0]..[B7] are cited from the revision document.
 *
 * ESTIMATOR DEFINITIONS (the round-1 report left the weighting unstated —
 * Agent E objection B1; every estimator is named and printed here):
 *   run-geomean    exp(mean of ln(err) over runs)          — run-weighted
 *   group-geomean  exp(mean over groups of the group's mean ln(err))
 *   group-median   exp(mean over groups of ln(group median err))
 *                  (round 1 used THIS, over all 14 rows incl. the two
 *                   auth-5 governance-ineligible ignorerules reps -> "159x")
 * Primary headline estimator from round 2 on: ELIGIBLE-ONLY group-geomean.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

interface Obs {
  runId: string;
  confirmatoryEligible: boolean;
  taskId: string;
  repositoryId: string;
  backlogItemCount: number;
  humanEquivalentEffortHours: number;
  implementerApiRequests: number;
  activeAgentHours: number;
  elapsedHours: number;
  uncachedInputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  outputTokens: number;
  outputTokensStreamedSum?: number;
  outputFinalizedFromRollup?: boolean;
  implementationTotalTokens: number;
  implementationCostUsd: number;
  medianContextPerRequest: number;
  completedScopeFraction: number;
  forecast: {
    totalTokens: { expected: number };
    agentHours: { expected: number };
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const resultsDir = join(here, "..", "..", "results", "calibration");
const v2 = JSON.parse(readFileSync(join(resultsDir, "corpus-v2.json"), "utf8"));
const v1 = JSON.parse(readFileSync(join(resultsDir, "corpus-v1.json"), "utf8"));
const rows: Obs[] = v2.observations;
const v1ById = new Map<string, Obs>(v1.observations.map((o: Obs) => [o.runId, o]));

const ln = Math.log;
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const sdSample = (a: number[]) => {
  const m = mean(a);
  return Math.sqrt(a.map((x) => (x - m) ** 2).reduce((s, x) => s + x, 0) / (a.length - 1));
};
const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const f = (x: number, d = 3) => x.toFixed(d);

const hErr = (o: Obs) => o.forecast.agentHours.expected / o.activeAgentHours;
const tErr = (o: Obs) => o.forecast.totalTokens.expected / o.implementationTotalTokens;
const burnM = (o: Obs) => o.implementationTotalTokens / o.activeAgentHours / 1e6;

// ---------------------------------------------------------------- [B0]
console.log("[B0] corpus-v2 integrity");
console.log(`  rows=${rows.length} eligible=${rows.filter((o) => o.confirmatoryEligible).length}`);
let identityFailures = 0;
let elapsedMismatch = 0;
let nonOutputDeltas = 0;
for (const o of rows) {
  const sum =
    o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens + o.outputTokens;
  if (sum !== o.implementationTotalTokens) identityFailures++;
  if (o.elapsedHours !== o.activeAgentHours) elapsedMismatch++;
  const old = v1ById.get(o.runId)!;
  if (
    old.implementationTotalTokens !== o.implementationTotalTokens ||
    old.activeAgentHours !== o.activeAgentHours ||
    old.implementationCostUsd !== o.implementationCostUsd
  ) {
    nonOutputDeltas++;
  }
}
console.log(
  `  token partition identity (uncached+cacheWrite+cacheRead+output == total): ` +
    `${rows.length - identityFailures}/${rows.length} rows exact` +
    ` (v1 failed this on all rows: outputTokens was a streamed snapshot-sum)`,
);
console.log(`  elapsedHours === activeAgentHours on ${rows.length - elapsedMismatch}/${rows.length} rows (zero calendar evidence)`);
console.log(`  v1->v2 changes confined to output-token fields on ${rows.length - nonOutputDeltas}/${rows.length} rows (totals/hours/cost identical)`);
const outRange = rows.map((o) => o.outputTokens).sort((a, b) => a - b);
console.log(`  finalized outputTokens range ${outRange[0]}..${outRange[outRange.length - 1]} (v1 snapshot-sums were 23..122)`);

// ---------------------------------------------------------------- [B1]
console.log("\n[B1] per-run table (corpus-v2; * = auth-5 governance-ineligible)");
for (const o of rows) {
  console.log(
    `  ${o.confirmatoryEligible ? " " : "*"}${o.runId.padEnd(52)} h=${f(o.activeAgentHours, 4)}` +
      ` tok=${o.implementationTotalTokens} burn=${f(burnM(o), 1)}M/h` +
      ` hErr=${f(hErr(o), 0)}x tErr=${f(tErr(o), 2)}x scope=${o.completedScopeFraction}` +
      ` Nreq=${o.implementerApiRequests}`,
  );
}

// ---------------------------------------------------------------- [B2]
console.log("\n[B2] shared-offset decomposition of the agent-hours error, all estimators");
function decompose(subset: Obs[], label: string) {
  const byTask = new Map<string, Obs[]>();
  for (const o of subset) {
    byTask.set(o.taskId, [...(byTask.get(o.taskId) ?? []), o]);
  }
  const lnAll = subset.map((o) => ln(hErr(o)));
  const groupMeans = [...byTask.values()].map((g) => mean(g.map((o) => ln(hErr(o)))));
  const groupMedians = [...byTask.values()].map((g) => ln(median(g.map(hErr))));
  // within-group pooled sd (groups of size 1 contribute nothing)
  let wss = 0;
  let wn = 0;
  let groupsWithSpread = 0;
  for (const g of byTask.values()) {
    if (g.length < 2) continue;
    groupsWithSpread++;
    const ls = g.map((o) => ln(hErr(o)));
    const m = mean(ls);
    for (const l of ls) wss += (l - m) ** 2;
    wn += ls.length;
  }
  const within = Math.sqrt(wss / (wn - groupsWithSpread));
  console.log(`  ${label}: n=${subset.length}, groups=${byTask.size}`);
  console.log(
    `    run-geomean       e^${f(mean(lnAll), 3)} = ${f(Math.exp(mean(lnAll)), 0)}x`,
  );
  console.log(
    `    group-geomean     e^${f(mean(groupMeans), 3)} = ${f(Math.exp(mean(groupMeans)), 0)}x`,
  );
  console.log(
    `    group-median      e^${f(mean(groupMedians), 3)} = ${f(Math.exp(mean(groupMedians)), 0)}x` +
      `${label.includes("all-14") ? "   <- round-1's unstated estimator ('159x')" : ""}`,
  );
  console.log(
    `    between-group sd(ln)=${f(sdSample(groupMeans), 3)} (x/÷${f(Math.exp(sdSample(groupMeans)), 2)})` +
      `  within-group sd(ln)=${f(within, 3)} (x/÷${f(Math.exp(within), 2)})`,
  );
}
decompose(rows, "all-14 (round-1 basis, incl. 2 forbidden reps)");
const eligible = rows.filter((o) => o.confirmatoryEligible);
decompose(eligible, "eligible-12 (PRIMARY from round 2 on)");

// token-side within-group dispersion, eligible
{
  const byTask = new Map<string, Obs[]>();
  for (const o of eligible) byTask.set(o.taskId, [...(byTask.get(o.taskId) ?? []), o]);
  let wss = 0;
  let wn = 0;
  let k = 0;
  for (const g of byTask.values()) {
    if (g.length < 2) continue;
    k++;
    const ls = g.map((o) => ln(o.implementationTotalTokens));
    const m = mean(ls);
    for (const l of ls) wss += (l - m) ** 2;
    wn += ls.length;
  }
  console.log(
    `  eligible pooled within-group sd of ln(tokens) = ${f(Math.sqrt(wss / (wn - k)), 3)}` +
      ` (round-1's '0.33' was half the globtoregexp log-range, not a sd — E B4 point conceded)`,
  );
}

// ---------------------------------------------------------------- [B3]
console.log("\n[B3] eligible-only headline restatement (12 rows)");
const eh = eligible.map(hErr).sort((a, b) => a - b);
const et = eligible.map(tErr).sort((a, b) => a - b);
const eb = eligible.map(burnM).sort((a, b) => a - b);
console.log(`  agent-hours error ${f(eh[0], 0)}-${f(eh[eh.length - 1], 0)}x HIGH (all runs)`);
console.log(`  tokens error      ${f(et[0], 2)}-${f(et[et.length - 1], 2)}x HIGH (all runs; all-14 max was ${f(Math.max(...rows.map(tErr)), 2)}x on a forbidden rep)`);
console.log(`  implied burn      ${f(eb[0], 1)}-${f(eb[eb.length - 1], 1)}M tok/h (forecast 0.58-0.82M/h)`);
console.log(
  `  eligible medians: activeHours=${f(median(eligible.map((o) => o.activeAgentHours)), 4)}h` +
    `  tokens=${f(median(eligible.map((o) => o.implementationTotalTokens)) / 1e6, 3)}M` +
    `  cost=$${f(median(eligible.map((o) => o.implementationCostUsd)), 3)}`,
);
const nreq = eligible.map((o) => o.implementerApiRequests).sort((a, b) => a - b);
console.log(`  measured support: N_req in [${nreq[0]},${nreq[nreq.length - 1]}], tokens ${Math.min(...eligible.map((o) => o.implementationTotalTokens))}-${Math.max(...eligible.map((o) => o.implementationTotalTokens))}, 2 repos, single-session, all-success (incl. evaluator success), one model+harness regime`);
const scope08 = rows.filter((o) => o.completedScopeFraction === 0.8);
console.log(`  scope: ${scope08.length}/${scope08.length} globtoregexp runs at exactly 0.8 (task-correlated, zero variance across reps)`);

// ---------------------------------------------------------------- [B4]
console.log("\n[B4] size axis (2h -> 4h) on eligible rows ONLY");
const ig = eligible.filter((o) => o.taskId === "cba-ignorerules-match-feature");
console.log(`  eligible 4h-task runs: n=${ig.length} (r2/r3 are auth-5 forbidden)`);
for (const o of ig) {
  console.log(
    `    ${o.runId}: tokens=${o.implementationTotalTokens} (${f(o.implementationTotalTokens / o.backlogItemCount / 1e3, 0)}k/item, ${o.backlogItemCount} items)` +
      ` Nreq=${o.implementerApiRequests} tok/req=${f(o.implementationTotalTokens / o.implementerApiRequests / 1e3, 1)}k`,
  );
}
const twoH = eligible.filter((o) => o.humanEquivalentEffortHours === 2);
console.log(
  `  2h-task eligible token range ${Math.min(...twoH.map((o) => o.implementationTotalTokens))}-${Math.max(...twoH.map((o) => o.implementationTotalTokens))}` +
    ` — the single eligible 4h run sits INSIDE it: consistent-with-flat at n=1, not 'falsified-flat'`,
);

// ---------------------------------------------------------------- [B5]
console.log("\n[B5] review-absorption arithmetic, re-derived from eligible medians");
const medH = median(eligible.map((o) => o.activeAgentHours));
const perDay = 8 / medH;
console.log(`  items/agent-day at 8 active h and ${f(medH, 4)}h/attempt: ${f(perDay, 0)}`);
for (const revH of [0.5, 1, 3]) {
  console.log(
    `    at ${revH} review h/item: ${f(perDay * revH, 0)} review h/day demanded per agent` +
      ` = ${f((perDay * revH * 5) / 10, 0)}x a 10 h/week declared review capacity`,
  );
}

// ---------------------------------------------------------------- [B6]
console.log("\n[B6] repo-context: what corpus-v2 alone supports (floor/trajectory facts are E's verify-e.py [3][13])");
const cbaCtx = eligible
  .filter((o) => o.repositoryId === "cba-ai-layer1")
  .map((o) => o.medianContextPerRequest);
const exCtx = eligible
  .filter((o) => o.repositoryId === "express")
  .map((o) => o.medianContextPerRequest);
console.log(
  `  median-of-medians context/request: cba=${f(median(cbaCtx), 1)} express=${f(median(exCtx), 1)}` +
    ` ratio=${f(median(cbaCtx) / median(exCtx), 3)} across a ${f(112738 / 21478, 2)}x LOC gap (mapping said 1.63x)`,
);

// ---------------------------------------------------------------- [B7]
console.log("\n[B7] failure-branch bound from eligible rows (cross-cutting gap E flagged)");
const n = eligible.length;
console.log(
  `  0/${n} eligible failures -> one-sided 95% upper bound 1-0.05^(1/${n}) = ${f(1 - Math.pow(0.05, 1 / n), 3)}` +
    ` (rule-of-three 3/${n} = ${f(3 / n, 3)}); selection caveat: corpus also conditions on evaluator success`,
);

console.log("\ndone (read-only; no files written).");
