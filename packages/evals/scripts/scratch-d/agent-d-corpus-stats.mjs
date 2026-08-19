// Agent D scratch: corpus-v1 derived statistics for the forecast-chain redesign.
// Reads the immutable corpus only. No network, no writes outside stdout.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const corpusPath = join(here, "..", "..", "results", "calibration", "corpus-v1.json");
const corpus = JSON.parse(readFileSync(corpusPath, "utf8"));

const rows = corpus.observations.map((o) => {
  const outputTotal =
    o.implementationTotalTokens - o.uncachedInputTokens - o.cacheCreationTokens - o.cacheReadTokens;
  const req = o.implementerApiRequests;
  const derived = {
    runId: o.runId.replace("cba-ai-layer1--", "cba:").replace("express--", "exp:"),
    repo: o.repositoryId,
    task: o.taskId.split("-").slice(1, 3).join("-"),
    complexity: o.taskComplexity,
    effortH: o.humanEquivalentEffortHours,
    items: o.backlogItemCount,
    accCriteria: o.acceptanceCriteriaCount,
    turns: o.turns,
    req,
    reqPerEffortH: req / o.humanEquivalentEffortHours,
    reqPerItem: req / o.backlogItemCount,
    reqPerCriterion: req / o.acceptanceCriteriaCount,
    activeH: o.activeAgentHours,
    hoursPerEffortH: o.activeAgentHours / o.humanEquivalentEffortHours,
    tokTotal: o.implementationTotalTokens,
    tokPerReq: o.implementationTotalTokens / req,
    medCtxPerReq: o.medianContextPerRequest,
    outputTotal,
    outputPerTurn: outputTotal / o.turns,
    cacheReadShareOfInput:
      o.cacheReadTokens / (o.uncachedInputTokens + o.cacheCreationTokens + o.cacheReadTokens),
    burnPerActiveH: o.implementationTotalTokens / o.activeAgentHours,
    reqPerActiveH: req / o.activeAgentHours,
    apiSecPerReq: (o.apiDurationHours * 3600) / req,
    nonApiShare: (o.elapsedHours - o.apiDurationHours) / o.elapsedHours,
    costUsd: o.implementationCostUsd,
    costPerMTok: (o.implementationCostUsd / o.implementationTotalTokens) * 1e6,
    // forecast comparison
    fTok: o.forecast.totalTokens.expected,
    fHours: o.forecast.agentHours.expected,
    tokRatioFvsA: o.forecast.totalTokens.expected / o.implementationTotalTokens,
    hoursRatioFvsA: o.forecast.agentHours.expected / o.activeAgentHours,
    burnRatioAvsF:
      o.implementationTotalTokens / o.activeAgentHours /
      (o.forecast.totalTokens.expected / o.forecast.agentHours.expected),
  };
  return derived;
});

const fmt = (n, d = 2) =>
  typeof n === "number" ? (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString("en-US") : n.toFixed(d)) : n;

console.log("PER RUN:");
for (const r of rows) {
  console.log(
    `${r.runId.padEnd(44)} eff=${r.effortH}h items=${r.items} req=${r.req} ` +
      `tok/req=${fmt(r.tokPerReq)} medCtx=${fmt(r.medCtxPerReq)} out/turn=${fmt(r.outputPerTurn)} ` +
      `activeH=${r.activeH.toFixed(4)} h/effH=${r.hoursPerEffortH.toFixed(4)} ` +
      `burn/h=${fmt(r.burnPerActiveH / 1e6)}M req/h=${fmt(r.reqPerActiveH, 0)} apiS/req=${fmt(r.apiSecPerReq)} ` +
      `nonApi=${(r.nonApiShare * 100).toFixed(1)}% cacheShare=${(r.cacheReadShareOfInput * 100).toFixed(1)}% ` +
      `F/A tok=${fmt(r.tokRatioFvsA)} F/A hrs=${fmt(r.hoursRatioFvsA, 0)} burnA/F=${fmt(r.burnRatioAvsF, 0)}`,
  );
}

function stats(name, values) {
  const v = [...values].sort((a, b) => a - b);
  const n = v.length;
  const med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
  const logs = v.map(Math.log);
  const mean = logs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(logs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  console.log(
    `${name.padEnd(34)} n=${n} min=${fmt(v[0])} med=${fmt(med)} max=${fmt(v[n - 1])} ` +
      `max/min=${(v[n - 1] / v[0]).toFixed(2)}x geoSD=${Math.exp(sd).toFixed(3)}x`,
  );
}

console.log("\nSTABILITY (all 14 runs; geoSD = exp(sd of ln x), lower = more stable link):");
stats("requests per task", rows.map((r) => r.req));
stats("requests per effort-hour", rows.map((r) => r.reqPerEffortH));
stats("requests per backlog item", rows.map((r) => r.reqPerItem));
stats("requests per acceptance criterion", rows.map((r) => r.reqPerCriterion));
stats("tokens per request", rows.map((r) => r.tokPerReq));
stats("median context per request", rows.map((r) => r.medCtxPerReq));
stats("output per turn", rows.map((r) => r.outputPerTurn));
stats("active hours per effort-hour", rows.map((r) => r.hoursPerEffortH));
stats("burn per active hour (M)", rows.map((r) => r.burnPerActiveH / 1e6));
stats("requests per active hour", rows.map((r) => r.reqPerActiveH));
stats("api seconds per request", rows.map((r) => r.apiSecPerReq));
stats("cost per M tokens (USD)", rows.map((r) => r.costPerMTok));
stats("total tokens per task", rows.map((r) => r.tokTotal));

console.log("\nFORECAST ERROR ENTRY (Forecast/Actual):");
stats("F/A agent-hours", rows.map((r) => r.hoursRatioFvsA));
stats("F/A total tokens", rows.map((r) => r.tokRatioFvsA));
stats("A/F burn per hour", rows.map((r) => r.burnRatioAvsF));
// forecast requests implied by chain: loops x iterations = agentHours x loopsPerHour x 1.456
// complexity simple->10, medium->8 loops/hour
const loopRate = { simple: 10, medium: 8, complex: 6 };
stats(
  "F/A requests (implied loopsXiter)",
  rows.map((r) => (r.fHours * loopRate[r.complexity] * 1.456) / r.req),
);

console.log("\nBY REPO median tok/req and req/task:");
for (const repo of ["cba-ai-layer1", "express"]) {
  const sub = rows.filter((r) => r.repo === repo);
  const med = (xs) => {
    const v = [...xs].sort((a, b) => a - b);
    return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  };
  console.log(
    `${repo.padEnd(14)} n=${sub.length} med tok/req=${fmt(med(sub.map((r) => r.tokPerReq)))} ` +
      `med ctx/req=${fmt(med(sub.map((r) => r.medCtxPerReq)))} med req=${med(sub.map((r) => r.req))} ` +
      `med burn/h=${fmt(med(sub.map((r) => r.burnPerActiveH / 1e6)))}M med apiS/req=${fmt(med(sub.map((r) => r.apiSecPerReq)))}`,
  );
}
