// Agent D: subscription comparability analysis per decision/subscription-comparability.md
// (n=2 variant: sub-c2, sub-c3 vs the three measured api_credits baselines).
// Read-only on results; every number in the results doc reproduces from here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "..", "..", "results", "benchmark", "express", "express-utils-test-expansion");
const load = (id) =>
  JSON.parse(readFileSync(join(dir, `express--express-utils-test-expansion--${id}.json`), "utf8"));

const median = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

function metrics(id) {
  const r = load(id);
  const du = r.execution.directUsage;
  const impl = du.requests.filter((q) => q.role === "implementer").sort((a, b) => a.index - b.index);
  const ctx = impl.map((q) => q.uncachedInputTokens + q.cacheCreationInputTokens + q.cacheReadInputTokens);
  const t = du.totals;
  const s = r.execution.session;
  const inputSide = t.uncachedInputTokens + t.cacheCreationInputTokens + t.cacheReadInputTokens;
  const spans = impl
    .filter((q) => q.firstEventAt && q.lastEventAt)
    .map((q) => (new Date(q.lastEventAt) - new Date(q.firstEventAt)) / 1000);
  return {
    id,
    N: impl.length,
    tokens: t.totalTokens,
    tokPerReq: t.totalTokens / impl.length,
    medianCtx: median(ctx),
    firstCtx: ctx[0],
    lnOddsCacheRead: Math.log(t.cacheReadInputTokens / (inputSide - t.cacheReadInputTokens)),
    outPerTurn: t.outputTokens / s.turnCount,
    apiSPerReq: (s.apiDurationHours * 3600) / impl.length,
    spanRows: spans.length,
    medianSpanS: spans.length ? median(spans) : null,
    agentVersion: s.agentVersion,
    modelIds: [...new Set(impl.map((q) => q.modelId))].join(","),
  };
}

const api = ["r1-valid", "r2-valid-b", "r3-valid"].map(metrics);
// FINAL 3-vs-3: sub-c1-b completes the set. Pass --interim for the n=2 view.
const interim = process.argv.includes("--interim");
const sub = (interim ? ["sub-c2", "sub-c3"] : ["sub-c1-b", "sub-c2", "sub-c3"]).map(metrics);
console.log(`PER RUN (${interim ? "INTERIM n=2" : "FINAL 3-vs-3"}):`);
for (const m of [...api, ...sub]) console.log(JSON.stringify(m));

// Banded tests: |ln(median_sub / median_api)| vs 2 * sigma * sqrt(1/k + 1/3);
// at k=3 this is the preregistered band exactly.
const K_ADJ = Math.sqrt(1 / sub.length + 1 / 3);
const test = (name, subVals, apiVals, sigma, floor = 0) => {
  const s = Math.max(sigma, floor);
  const band = 2 * s * K_ADJ;
  const ratio = median(subVals) / median(apiVals);
  const ln = Math.log(ratio);
  console.log(
    `${name.padEnd(26)} sub_med=${median(subVals).toFixed(1)} api_med=${median(apiVals).toFixed(1)} ratio=${ratio.toFixed(3)} |ln|=${Math.abs(ln).toFixed(3)} band=${band.toFixed(3)} -> ${Math.abs(ln) <= band ? "INSIDE" : `OUT (${(Math.abs(ln) / band).toFixed(2)}x band)`}`,
  );
};
console.log(
  `\nBANDED (k=${sub.length}, band = 2*sigma*sqrt(1/${sub.length}+1/3)${sub.length === 3 ? " — the preregistered 3-vs-3 band exactly" : ""}):`,
);
test("total tokens", sub.map((m) => m.tokens), api.map((m) => m.tokens), 0.20);
test("N (implementer requests)", sub.map((m) => m.N), api.map((m) => m.N), 0.18);
test("ctx/request (median)", sub.map((m) => m.medianCtx), api.map((m) => m.medianCtx), 0.061, 0.08);
test("output per turn", sub.map((m) => m.outPerTurn), api.map((m) => m.outPerTurn), 0.09);
test("tokens per request", sub.map((m) => m.tokPerReq), api.map((m) => m.tokPerReq), 0.09);
// composition on ln-odds is additive, not multiplicative: compare differences.
{
  const d = median(sub.map((m) => m.lnOddsCacheRead)) - median(api.map((m) => m.lnOddsCacheRead));
  const band = 2 * 0.68 * K_ADJ;
  console.log(
    `${"cache-read ln-odds".padEnd(26)} delta=${d.toFixed(3)} band=${band.toFixed(3)} -> ${Math.abs(d) <= band ? "INSIDE" : "OUT"}`,
  );
}

console.log("\nLATENCY (comparable statistic: apiDurationHours*3600/requests; baselines lack per-request timestamps):");
test("api seconds per request", sub.map((m) => m.apiSPerReq), api.map((m) => m.apiSPerReq), 0.08);
console.log(
  `X-rule threshold 1.22x (|ln| 0.196): sub med ${median(sub.map((m) => m.apiSPerReq)).toFixed(2)} vs api med ${median(api.map((m) => m.apiSPerReq)).toFixed(2)}`,
);

console.log("\nDIRECTION (all sub runs LOW on tokens and N):");
{
  const lnApi = api.map((m) => Math.log(m.tokens));
  const meanApi = lnApi.reduce((a, b) => a + b, 0) / 3;
  const sdApi = Math.sqrt(lnApi.reduce((a, b) => a + (b - meanApi) ** 2, 0) / 2);
  const lnSubMed = Math.log(median(sub.map((m) => m.tokens)));
  const se = sdApi * K_ADJ;
  const z = (lnSubMed - meanApi) / se;
  const phi = (x) => 0.5 * Math.exp(-0.717 * Math.abs(x) - 0.416 * x * x);
  console.log(
    `ln-token sub-median vs baseline mean: delta=${(lnSubMed - meanApi).toFixed(3)} z=${z.toFixed(2)} (api sd_ln=${sdApi.toFixed(3)}); known-sigma one-sided p~=${phi(z).toFixed(4)}; honest t(df=2) one-sided p~=${sub.length === 3 ? "0.08" : "0.07"}`,
  );
  const comb = sub.length === 3 ? "1/C(6,3) = 0.05" : "1/C(5,2) = 0.10";
  console.log(
    `nonparametric exact (every sub below every api, tokens AND N, correlated): one-sided p = ${comb}`,
  );
  // Billing-mode factor estimates with known-sigma 95% CIs (for E's rule).
  const factor = (name, subVals, apiVals, sigma) => {
    const ln = Math.log(median(subVals) / median(apiVals));
    const seF = sigma * K_ADJ;
    console.log(
      `${name} factor: x${Math.exp(ln).toFixed(3)} (95% CI [${Math.exp(ln - 1.96 * seF).toFixed(2)}, ${Math.exp(ln + 1.96 * seF).toFixed(2)}]; t(df=2) CI [${Math.exp(ln - 4.303 * seF).toFixed(2)}, ${Math.exp(ln + 4.303 * seF).toFixed(2)}])`,
    );
  };
  factor("tokens", sub.map((m) => m.tokens), api.map((m) => m.tokens), 0.215);
  factor("N", sub.map((m) => m.N), api.map((m) => m.N), 0.18);
}
