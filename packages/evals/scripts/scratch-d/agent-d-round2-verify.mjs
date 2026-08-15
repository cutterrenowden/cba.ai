// Agent D round-2 verification: corpus-v2 refresh, eligible-only restatement,
// frozen-forecast implied requests (by division), and independent verification
// of E's floor+increment context structure from raw per-request records.
// Read-only on results. No network, no cost.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const resultsDir = join(here, "..", "..", "results");
const corpus = JSON.parse(
  readFileSync(join(resultsDir, "calibration", "corpus-v2.json"), "utf8"),
);
const fmt = (n, d = 2) =>
  typeof n === "number" ? (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString("en-US") : n.toFixed(d)) : n;
const median = (xs) => {
  const v = [...xs].sort((a, b) => a - b);
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
};
const geoSD = (xs) => {
  const logs = xs.map(Math.log);
  const m = logs.reduce((a, b) => a + b, 0) / logs.length;
  return Math.exp(Math.sqrt(logs.reduce((a, b) => a + (b - m) ** 2, 0) / (logs.length - 1)));
};
const stats = (name, xs) => {
  const v = [...xs].sort((a, b) => a - b);
  console.log(
    `${name.padEnd(36)} n=${v.length} min=${fmt(v[0])} med=${fmt(median(v))} max=${fmt(v[v.length - 1])} max/min=${(v[v.length - 1] / v[0]).toFixed(2)}x geoSD=${geoSD(v).toFixed(3)}x`,
  );
};

// ---------------------------------------------------------------------------
// [1] corpus-v2 output finalization check vs round-1 derived identity
// ---------------------------------------------------------------------------
console.log("[1] corpus-v2 outputTokens vs round-1 identity (total-uncached-cc-cr):");
let allMatch = true;
for (const o of corpus.observations) {
  const derived =
    o.implementationTotalTokens - o.uncachedInputTokens - o.cacheCreationTokens - o.cacheReadTokens;
  if (derived !== o.outputTokens) {
    allMatch = false;
    console.log(`  MISMATCH ${o.runId}: v2=${o.outputTokens} derived=${derived}`);
  }
}
console.log(`  all 14 rows: v2 outputTokens === round-1 derived identity: ${allMatch}`);

// ---------------------------------------------------------------------------
// [2] Frozen-forecast implied loops/requests, recovered by DIVISION
// perLoopAllIn = 6000*1.456 + mappedCachedRead*1.12 + 10000*1.456 + 2500*1.456
// mappedCachedRead: clamp(50000 + 20000*log10(LOC/60000), 15000, 200000) * structural
// structural cba (12 pkgs): 1 + 0.25*log10(12)/log10(20); express single pkg: 1
// ---------------------------------------------------------------------------
console.log("\n[2] Frozen-forecast implied loops (fTok / perLoopAllIn) and requests (x1.456):");
const ITER = 1.3 * 1.12;
const mapped = (loc, pkgs, mono) => {
  const base = 50000 + 20000 * Math.log10(loc / 60000);
  const structural =
    pkgs > 1 ? 1 + 0.25 * Math.min(1, Math.log10(pkgs) / Math.log10(20)) : mono ? 1.125 : 1;
  return Math.min(Math.max(base * structural, 15000), 200000);
};
const seen = new Set();
const rows = [];
for (const o of corpus.observations) {
  const ctx = mapped(o.repositoryLinesOfCode, o.repositoryPackages, o.monorepo);
  const perLoopAllIn = 6000 * ITER + ctx * 1.12 + 10000 * ITER + 2500 * ITER;
  const loops = o.forecast.totalTokens.expected / perLoopAllIn;
  const reqImplied = loops * ITER;
  const perReqForecast = o.forecast.totalTokens.expected / reqImplied;
  rows.push({ o, reqImplied, perReqForecast });
  const key = o.taskId;
  if (!seen.has(key)) {
    seen.add(key);
    console.log(
      `  ${key.padEnd(36)} mappedCtx=${fmt(ctx)} implied loops=${loops.toFixed(2)} ` +
        `implied requests=${reqImplied.toFixed(1)} forecast tok/req=${fmt(perReqForecast)} ` +
        `(fHours=${o.forecast.agentHours.expected} -> loops/h=${(loops / o.forecast.agentHours.expected).toFixed(2)})`,
    );
  }
}
console.log("\n  Per-run F/A decomposition (frozen-forecast basis):");
for (const { o, reqImplied, perReqForecast } of rows) {
  const faReq = reqImplied / o.implementerApiRequests;
  const faSize = perReqForecast / (o.implementationTotalTokens / o.implementerApiRequests);
  const faTok = o.forecast.totalTokens.expected / o.implementationTotalTokens;
  console.log(
    `  ${o.runId.padEnd(46)} F/A req=${faReq.toFixed(2)} F/A tok-per-req=${faSize.toFixed(2)} product=${(faReq * faSize).toFixed(2)} F/A tokens=${faTok.toFixed(2)} elig=${o.confirmatoryEligible}`,
  );
}

// ---------------------------------------------------------------------------
// [3] Eligible-only restatement of the chain-decision quantities
// ---------------------------------------------------------------------------
console.log("\n[3] Eligible-only (n=12) vs all-14 key quantities:");
const derive = (o) => ({
  req: o.implementerApiRequests,
  tokPerReq: o.implementationTotalTokens / o.implementerApiRequests,
  hoursPerEffortH: o.activeAgentHours / o.humanEquivalentEffortHours,
  burn: o.implementationTotalTokens / o.activeAgentHours / 1e6,
  reqPerEffortH: o.implementerApiRequests / o.humanEquivalentEffortHours,
  outPerTurn:
    (o.implementationTotalTokens - o.uncachedInputTokens - o.cacheCreationTokens - o.cacheReadTokens) /
    o.turns,
  apiSecPerReq: (o.apiDurationHours * 3600) / o.implementerApiRequests,
  cacheReadShare:
    o.cacheReadTokens / (o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens),
});
for (const [label, set] of [
  ["ELIGIBLE-12", corpus.observations.filter((o) => o.confirmatoryEligible)],
  ["ALL-14", corpus.observations],
]) {
  console.log(`  -- ${label} --`);
  const d = set.map(derive);
  stats("  requests per task", d.map((x) => x.req));
  stats("  tokens per request", d.map((x) => x.tokPerReq));
  stats("  active hours per effort-hour", d.map((x) => x.hoursPerEffortH));
  stats("  burn per active hour (M)", d.map((x) => x.burn));
  stats("  requests per effort-hour", d.map((x) => x.reqPerEffortH));
  stats("  output per turn", d.map((x) => x.outPerTurn));
  stats("  api seconds per request", d.map((x) => x.apiSecPerReq));
}
const ign = corpus.observations.filter((o) => o.taskId === "cba-ignorerules-match-feature");
console.log(
  "  ignorerules (4h, 2 items) requests:",
  ign.map((o) => `${o.implementerApiRequests}${o.confirmatoryEligible ? "" : " [auth-5 FORBIDDEN]"}`).join(", "),
);
const elig2h = corpus.observations.filter((o) => o.confirmatoryEligible && o.humanEquivalentEffortHours === 2);
console.log(
  `  eligible 2h tasks requests: ${Math.min(...elig2h.map((o) => o.implementerApiRequests))}-${Math.max(...elig2h.map((o) => o.implementerApiRequests))} (n=${elig2h.length}); eligible 4h contrast n=1 (N=11)`,
);

// ---------------------------------------------------------------------------
// [4] Context trajectory structure from RAW per-request records
//     (independent re-verification of E's Rulings 2-3)
// ---------------------------------------------------------------------------
console.log("\n[4] Raw trajectories: first-request floor, plateau, session growth budget:");
const recordPath = (o) =>
  join(resultsDir, "benchmark", o.repositoryId, o.taskId, `${o.runId}.json`);
const traj = [];
for (const o of corpus.observations) {
  let rec;
  try {
    rec = JSON.parse(readFileSync(recordPath(o), "utf8"));
  } catch {
    console.log(`  (no raw record for ${o.runId})`);
    continue;
  }
  const reqs = rec.execution.directUsage.requests
    .filter((r) => r.role === "implementer")
    .sort((a, b) => a.index - b.index);
  const ctx = reqs.map((r) => r.uncachedInputTokens + r.cacheCreationInputTokens + r.cacheReadInputTokens);
  const N = ctx.length;
  const first = ctx[0];
  const last = ctx[N - 1];
  const growth = last - first; // session exploration budget B
  traj.push({ o, N, first, last, growth, ctx });
}
stats("  first-request context (floor)", traj.map((t) => t.first));
console.log(
  `    by repo: cba ${fmt(Math.min(...traj.filter((t) => t.o.repositoryId === "cba-ai-layer1").map((t) => t.first)))}-${fmt(Math.max(...traj.filter((t) => t.o.repositoryId === "cba-ai-layer1").map((t) => t.first)))}, express ${fmt(Math.min(...traj.filter((t) => t.o.repositoryId === "express").map((t) => t.first)))}-${fmt(Math.max(...traj.filter((t) => t.o.repositoryId === "express").map((t) => t.first)))}`,
);
stats("  final-request context (plateau)", traj.map((t) => t.last));
stats("  session growth budget B=last-first", traj.map((t) => t.growth));
console.log("  budget B by task group:");
const groups = new Map();
for (const t of traj) {
  if (!groups.has(t.o.taskId)) groups.set(t.o.taskId, []);
  groups.get(t.o.taskId).push(t);
}
for (const [task, ts] of groups) {
  console.log(
    `    ${task.padEnd(36)} B=${ts.map((t) => fmt(t.growth)).join(", ")} (N=${ts.map((t) => t.N).join(",")})`,
  );
}
// corr(ln N, ln B/(N-1)) — E reported corr(ln N, ln s) = -0.56
const lnN = traj.map((t) => Math.log(t.N));
const lnS = traj.map((t) => Math.log(t.growth / Math.max(1, t.N - 1)));
const corr = (a, b) => {
  const ma = a.reduce((x, y) => x + y, 0) / a.length;
  const mb = b.reduce((x, y) => x + y, 0) / b.length;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
};
console.log(`  corr(ln N, ln s) all runs: ${corr(lnN, lnS).toFixed(3)}`);
const glob = traj.filter((t) => t.o.taskId === "cba-globtoregexp-test-expansion");
console.log(
  `  corr(ln N, ln s) within globtoregexp (n=${glob.length}): ${corr(
    glob.map((t) => Math.log(t.N)),
    glob.map((t) => Math.log(t.growth / (t.N - 1))),
  ).toFixed(3)}`,
);

// Floor+increment vs mapping at express, and large-repo extrapolation
console.log("\n[5] Floor+increment vs mapping:");
const cbaT = traj.filter((t) => t.o.repositoryId === "cba-ai-layer1");
const expT = traj.filter((t) => t.o.repositoryId === "express");
const floorAll = median(traj.map((t) => t.first));
const cbaPlateau = median(cbaT.map((t) => t.last));
const expPlateau = median(expT.map((t) => t.last));
console.log(
  `  repo-invariant floor (median first-request, all runs): ${fmt(floorAll)}`,
);
console.log(
  `  plateau: cba med ${fmt(cbaPlateau)}, express med ${fmt(expPlateau)}; increment: cba ${fmt(cbaPlateau - floorAll)}, express ${fmt(expPlateau - floorAll)}`,
);
console.log(
  `  median ctx/request: cba ${fmt(median(cbaT.map((t) => t.o.medianContextPerRequest)))}, express ${fmt(median(expT.map((t) => t.o.medianContextPerRequest)))} — cross-repo ratio ${(median(cbaT.map((t) => t.o.medianContextPerRequest)) / median(expT.map((t) => t.o.medianContextPerRequest))).toFixed(3)} over a ${(112738 / 21478).toFixed(2)}x LOC gap; mapping predicts ${(mapped(112738, 12, true) / mapped(21478, 1, false)).toFixed(2)}x`,
);
const largeRepoMapping = mapped(5_000_000, 40, true);
console.log(
  `  5M-LOC monorepo: mapping predicts ${fmt(largeRepoMapping)}/request; floor+increment predicts ~${fmt(floorAll)} + increment (measured 11-22k, growing at most a few k/decade) = ~55-70k -> mapping over-predicts ~${(largeRepoMapping / 65000).toFixed(1)}x`,
);

// ---------------------------------------------------------------------------
// [6] Path-B independent anchor: effort-route x burn (no N_req consumed)
// ---------------------------------------------------------------------------
console.log("\n[6] Effort-anchored Path B (effort x calibrated h/effH x measured burn):");
const elig = corpus.observations.filter((o) => o.confirmatoryEligible);
const hE = median(elig.map((o) => o.activeAgentHours / o.humanEquivalentEffortHours));
const bE = median(elig.map((o) => o.implementationTotalTokens / o.activeAgentHours));
console.log(
  `  eligible medians: h/effH=${hE.toFixed(4)}, burn=${fmt(bE / 1e6)}M/h -> tokens per effort-h = ${fmt((hE * bE) / 1000)}k`,
);
for (const o of elig) {
  const pred = o.humanEquivalentEffortHours * hE * bE;
  // in-sample consistency read only, not validation
  if (o.runId.includes("r1-valid") || o.runId.includes("ignorerules--r1"))
    console.log(
      `  ${o.runId.padEnd(46)} pathB=${fmt(pred)} actual=${fmt(o.implementationTotalTokens)} ratio=${(pred / o.implementationTotalTokens).toFixed(2)}`,
    );
}

// ---------------------------------------------------------------------------
// [7] Failure conditioning
// ---------------------------------------------------------------------------
console.log("\n[7] Failure conditioning: corpus is success-conditioned (implementation AND evaluator).");
console.log(
  `  completedScopeFraction: ${corpus.observations.map((o) => o.completedScopeFraction).join(", ")}`,
);
console.log(`  rule-of-three upper bound on unobserved catastrophic-failure rate at n=14: 3/14 = ${(3 / 14).toFixed(3)}`);
