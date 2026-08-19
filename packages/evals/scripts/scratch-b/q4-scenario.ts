/**
 * Agent B round-4 cross-horizon scenario arithmetic — AMENDED (round 4b).
 *
 * Reproduces every number in
 * docs/review/2026-08-15-calibration-phase/round4/agent-B-crosshorizon.md
 * (original sections via the [LEGACY] block, amended sections via [Q2A]+).
 *
 * Round-4b amendments (E's attack, accepted by the coordinator):
 *  - PRIOR-PROVENANCE GATE: while the program's binding-constraint link
 *    (review service time, until E1) has provenance PRIOR, the engine
 *    REFUSES calendar and total-delivery-cost outputs; compute outputs
 *    with measured links still emit, with bands.
 *  - Review priors re-derived: production's avgReviewHoursPerAiPacket=3
 *    is a CENTRAL prior, not an adversary; optimistic re-anchored near
 *    production's reviewFraction benchmark (~0.2h on a 2h item);
 *    adversarial = an ordinary bad quarter (2 extra rounds at 3h).
 *  - regimeDrift removed from band inputs (it is G3c's POLICY dial and
 *    must never sit inside anything labeled "honest band").
 *  - Out-of-support items no longer freeze tokens/request at in-support
 *    values: H_sess and large-item context are unmeasured; widened.
 *  - The prior span and the measured correlated width (G3, measured
 *    components only) are COMBINED, and the result is labeled a LOWER
 *    BOUND on honest width.
 *  - Coverage numerals demoted to illustration; the robust form is the
 *    impossibility check (coverage cannot reach 50% without out-of-
 *    support N at/below the measured minimum).
 *
 * Deterministic, read-only, no network, no cost, no RNG.
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-b/q4-scenario.ts
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

interface Obs {
  runId: string;
  confirmatoryEligible: boolean;
  implementerApiRequests: number;
  activeAgentHours: number;
  implementationTotalTokens: number;
  implementationCostUsd: number;
}

const here = dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(
  readFileSync(
    join(here, "..", "..", "results", "calibration", "corpus-v2.json"),
    "utf8",
  ),
);
const eligible: Obs[] = corpus.observations.filter(
  (o: Obs) => o.confirmatoryEligible,
);

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const f = (x: number, d = 2) => x.toFixed(d);

// ---------------------------------------------------------------- [Q0]
console.log("[Q0] measured anchors (eligible-12, corpus-v2)");
const medTok = median(eligible.map((o) => o.implementationTotalTokens));
const medH = median(eligible.map((o) => o.activeAgentHours));
const medN = median(eligible.map((o) => o.implementerApiRequests));
const tokPerReq = eligible.map(
  (o) => o.implementationTotalTokens / o.implementerApiRequests,
);
const ratePerM = median(
  eligible.map((o) => (o.implementationCostUsd / o.implementationTotalTokens) * 1e6),
);
const nMin = Math.min(...eligible.map((o) => o.implementerApiRequests));
const nMax = Math.max(...eligible.map((o) => o.implementerApiRequests));
console.log(
  `  median attempt: ${f(medTok / 1e6, 3)}M tok, ${f(medH, 4)} h, N=${medN} req; ` +
    `tok/req ${f(Math.min(...tokPerReq) / 1e3, 1)}-${f(Math.max(...tokPerReq) / 1e3, 1)}k (median ${f(median(tokPerReq) / 1e3, 1)}k); ` +
    `cost ${f(ratePerM, 3)} $/M (median per-run rate)`,
);
console.log(
  `  measured N support [${nMin},${nMax}] — support ENDS AT ${nMax}; nothing measured above it. ` +
    `between-group sd(ln)=0.391 (df=3, own CI [0.22,1.46] per E); within-group sd(ln tok)=0.206`,
);

// ---------------------------------------------------------------- [Q1]
const PROGRAM = {
  backlogItems: 200,
  aiSuitableShare: 0.7, // -> 140 AI items, 60 human items
  agents: 3,
  declaredReviewHoursPerWeek: 20, // two reviewers at 10 h/wk
  deadlineWeeks: 13,
  // PRIOR, and unverifiable at plan time (G1 keys on declared sizing).
  // NOTE (E audit): applied after scope growth — assumes scope-growth
  // items split in-/out-of-support at the same 40%. Trivial effect; stated.
  inSupportShare: 0.4,
};
console.log("\n[Q1] hypothetical Q4 program:", JSON.stringify(PROGRAM));

interface Tri {
  opt: number;
  central: number;
  adv: number;
}
type Key = "opt" | "central" | "adv";

interface Links {
  nInSupport: Tri; // measured range only
  tokPerReqIn: Tri; // measured range only
  tokPerReqOut: Tri; // PRIOR above measured range (H_sess unmeasured)
  nOutSupport: Tri; // PRIOR
  rework: Tri; // PRIOR
  failureRedo: Tri; // bounded (B7 <= 0.221)
  integrationItems: Tri; // PRIOR
  scopeGrowth: Tri; // PRIOR
  interference: Tri; // PRIOR
  regimeDrift: Tri; // POLICY (G3c) — must be 1.0 in any "band" run
  reviewFirstH: Tri; // PRIOR — the binding-constraint link
  reviewExtraRounds: Tri; // PRIOR
  reviewReReviewH: Tri; // PRIOR
  specAuthoringH: Tri; // PRIOR
}

/** Round-4 ORIGINAL parameterization — SUPERSEDED by round 4b; kept so the
 * original document sections remain reproducible. Its defects (E's attack):
 * adv review prior = production's CENTRAL benchmark; regimeDrift inside the
 * band; out-of-support tok/req frozen at measured values. */
const LEGACY: Links = {
  nInSupport: { opt: 11, central: 11, adv: 14 },
  tokPerReqIn: { opt: 49_000, central: 57_500, adv: 66_800 },
  tokPerReqOut: { opt: 49_000, central: 57_500, adv: 66_800 },
  nOutSupport: { opt: 30, central: 60, adv: 150 },
  rework: { opt: 1.0, central: 1.2, adv: 1.6 },
  failureRedo: { opt: 1.0, central: 1.1, adv: 1.25 },
  integrationItems: { opt: 0.0, central: 0.08, adv: 0.15 },
  scopeGrowth: { opt: 1.0, central: 1.15, adv: 1.35 },
  interference: { opt: 1.0, central: 1.05, adv: 1.15 },
  regimeDrift: { opt: 1.0, central: 1.0, adv: 1.4 },
  reviewFirstH: { opt: 0.5, central: 1.5, adv: 3.0 },
  reviewExtraRounds: { opt: 0.0, central: 0.7, adv: 1.5 },
  reviewReReviewH: { opt: 0.3, central: 0.75, adv: 1.5 },
  specAuthoringH: { opt: 0.5, central: 1.5, adv: 3.0 },
};

/** Round-4b AMENDED parameterization. */
const AMENDED: Links = {
  nInSupport: { opt: 11, central: 11, adv: 14 }, // measured
  tokPerReqIn: { opt: 49_000, central: 57_500, adv: 66_800 }, // measured
  // PRIOR — out-of-support per-request size. H_sess (multi-session context
  // re-establishment) and large-item exploration budgets are UNMEASURED;
  // the adversarial is widened beyond the measured range on purpose.
  tokPerReqOut: { opt: 49_000, central: 65_000, adv: 100_000 },
  nOutSupport: { opt: 30, central: 60, adv: 150 }, // PRIOR
  rework: { opt: 1.0, central: 1.2, adv: 1.6 }, // PRIOR
  failureRedo: { opt: 1.0, central: 1.1, adv: 1.25 }, // bounded
  integrationItems: { opt: 0.0, central: 0.08, adv: 0.15 }, // PRIOR
  scopeGrowth: { opt: 1.0, central: 1.15, adv: 1.35 }, // PRIOR
  interference: { opt: 1.0, central: 1.05, adv: 1.15 }, // PRIOR
  // POLICY DIAL (G3c): excluded from every band. Reported separately.
  regimeDrift: { opt: 1.0, central: 1.0, adv: 1.0 },
  // PRIOR — re-derived: optimistic near production's reviewFraction
  // benchmark (~10% of a 2h item = 0.2h); CENTRAL = production's
  // avgReviewHoursPerAiPacket = 3 (a benchmark, not a worst case);
  // adversarial = an ordinary bad quarter (E): 6h first + 2 rounds x 3h.
  reviewFirstH: { opt: 0.2, central: 3.0, adv: 6.0 },
  reviewExtraRounds: { opt: 0.0, central: 0.7, adv: 2.0 },
  reviewReReviewH: { opt: 0.1, central: 1.5, adv: 3.0 },
  specAuthoringH: { opt: 0.5, central: 1.5, adv: 3.0 }, // PRIOR
};

interface Result {
  aiItems: number;
  tokensM: number;
  costUsd: number;
  agentHours: number;
  reviewHours: number;
  reviewDemandPerWeek: number;
  reviewCapacityMultiple: number;
  specHours: number;
}

function run(L: Links, k: Key): Result {
  const baseAi = PROGRAM.backlogItems * PROGRAM.aiSuitableShare;
  const aiItems = baseAi * L.scopeGrowth[k] * (1 + L.integrationItems[k]);
  const nIn = Math.round(aiItems * PROGRAM.inSupportShare);
  const nOut = aiItems - nIn;
  const consumptionMult =
    L.rework[k] * L.failureRedo[k] * L.interference[k] * L.regimeDrift[k];
  // NOTE (E audit): ratePerM is a measured SMALL-TASK composition rate;
  // cache composition at N~150 is unmeasured. Immaterial at these dollars.
  const tokens =
    (nIn * L.nInSupport[k] * L.tokPerReqIn[k] +
      nOut * L.nOutSupport[k] * L.tokPerReqOut[k]) *
    consumptionMult;
  const agentHours =
    (nIn * medH * (L.nInSupport[k] / medN) +
      nOut * medH * (L.nOutSupport[k] / medN)) *
    consumptionMult;
  const reviewPerItem =
    L.reviewFirstH[k] + L.reviewExtraRounds[k] * L.reviewReReviewH[k];
  const reviewHours = aiItems * reviewPerItem;
  const reviewDemandPerWeek = reviewHours / PROGRAM.deadlineWeeks;
  return {
    aiItems: Math.round(aiItems),
    tokensM: tokens / 1e6,
    costUsd: (tokens / 1e6) * ratePerM,
    agentHours,
    reviewHours,
    reviewDemandPerWeek,
    reviewCapacityMultiple: reviewDemandPerWeek / PROGRAM.declaredReviewHoursPerWeek,
    specHours: aiItems * L.specAuthoringH[k],
  };
}

// ---------------------------------------------------------------- [LEGACY]
console.log(
  "\n[LEGACY — SUPERSEDED by round 4b; reproduces the ORIGINAL round-4 document sections]",
);
{
  const legacy = {} as Record<Key, Result>;
  for (const k of ["opt", "central", "adv"] as Key[]) {
    legacy[k] = run(LEGACY, k);
    const r = legacy[k];
    console.log(
      `  ${k.padEnd(7)} aiItems=${r.aiItems}  tokens=${f(r.tokensM, 0)}M  cost=$${f(r.costUsd, 0)}` +
        `  reviewH=${f(r.reviewHours, 0)}  reviewerBoundWeeks=${f(r.reviewHours / PROGRAM.declaredReviewHoursPerWeek, 1)}`,
    );
  }
  console.log(
    `  legacy band ratios: tokens adv/opt = ${f(legacy.adv.tokensM / legacy.opt.tokensM, 1)}x; ` +
      `calendar adv/opt = ${f(legacy.adv.reviewHours / legacy.opt.reviewHours, 1)}x  (labels falsified by E round-4b)`,
  );
}

// ---------------------------------------------------------------- [Q2A]
console.log("\n[Q2A] AMENDED scenario arithmetic (regime dial excluded; review priors re-derived; out-of-support tok/req widened)");
const results = {} as Record<Key, Result>;
for (const k of ["opt", "central", "adv"] as Key[]) {
  results[k] = run(AMENDED, k);
  const r = results[k];
  console.log(
    `  ${k.padEnd(7)} aiItems=${r.aiItems}  tokens=${f(r.tokensM, 0)}M  cost=$${f(r.costUsd, 0)}  agentActiveH=${f(r.agentHours, 0)}` +
      `  reviewH=${f(r.reviewHours, 0)}  reviewDemand=${f(r.reviewDemandPerWeek, 1)}h/wk (x${f(r.reviewCapacityMultiple, 1)} declared)` +
      `  specAuthoringH=${f(r.specHours, 0)}`,
  );
}
const naiveItems = PROGRAM.backlogItems * PROGRAM.aiSuitableShare;
const naiveTokM = (naiveItems * medTok) / 1e6;
console.log(
  `  naive   aiItems=${naiveItems}  tokens=${f(naiveTokM, 0)}M  cost=$${f(naiveTokM * ratePerM, 0)}  agentActiveH=${f(naiveItems * medH, 1)}` +
    `  <- the anchor the band exists to destroy (sits ${f(naiveTokM / results.opt.tokensM, 2)}x the optimistic bound: BELOW it)`,
);
console.log(
  `  prior span (tokens): adv/opt = ${f(results.adv.tokensM / results.opt.tokensM, 1)}x — A LOWER BOUND on honest width, not "the band"`,
);

// ---------------------------------------------------------------- [Q3A]
console.log("\n[Q3A] measured correlated width (G3, MEASURED components only — G3c dial excluded) and the COMBINED lower bound");
const z90 = 1.6449;
const betweenGroup = 0.391; // df=3
const crossContext = 0.18; // G3b
const sharedMeasured = Math.sqrt(betweenGroup ** 2 + crossContext ** 2);
const bandFactor = Math.exp(z90 * sharedMeasured); // one-sided x/÷
console.log(
  `  shared measured sd = sqrt(0.391^2 + 0.18^2) = ${f(sharedMeasured, 3)} -> 90% width x/÷${f(bandFactor, 2)}` +
    ` (df=3 CI ends: x/÷${f(Math.exp(z90 * Math.sqrt(0.22 ** 2 + crossContext ** 2)), 2)} to x/÷${f(Math.exp(z90 * Math.sqrt(1.46 ** 2 + crossContext ** 2)), 2)})`,
);
const combinedLow = results.opt.tokensM / bandFactor;
const combinedHigh = results.adv.tokensM * bandFactor;
console.log(
  `  COMBINED tokens lower-bound band: ${f(combinedLow, 0)}M - ${f(combinedHigh, 0)}M = AT LEAST ${f(combinedHigh / combinedLow, 0)}x wide` +
    ` (prior span ${f(results.adv.tokensM / results.opt.tokensM, 1)}x  x  measured correlated span ${f(bandFactor ** 2, 1)}x), BEFORE the G3c policy dial`,
);
console.log(
  `  idiosyncratic after sqrt(140): ${f(0.206 / Math.sqrt(140), 3)} — negligible; G3's no-diversification rule carries the width`,
);

// ---------------------------------------------------------------- [Q4A]
console.log("\n[Q4A] PRIOR-PROVENANCE GATE (round-4b structural amendment, DRIVER_INTEGRITY-style)");
const bindingLink = {
  name: "review service time per item",
  provenance: "PRIOR", // becomes MEASURED when E1 exists
};
console.log(`  binding-constraint link: "${bindingLink.name}", provenance=${bindingLink.provenance}`);
if (bindingLink.provenance !== "MEASURED") {
  console.log("  CALENDAR OUTPUT: REFUSED — no completion date or duration band is emitted.");
  console.log("  TOTAL-DELIVERY-COST OUTPUT: REFUSED — human review/spec hours are prior-priced.");
  console.log("  EMITTED INSTEAD:");
  console.log(
    `    (a) compute band (measured links): $${f(combinedLow * ratePerM, 0)}-$${f(combinedHigh * ratePerM, 0)} -> a compute-budget cap decision is safe`,
  );
  console.log(
    `    (b) feasibility screen: review demand x${f(results.opt.reviewCapacityMultiple, 1)} / x${f(results.central.reviewCapacityMultiple, 1)} / x${f(results.adv.reviewCapacityMultiple, 1)} of declared capacity` +
      ` (opt/central/adv) — reviewer-bound under ALL non-optimistic priors; and this screen UNDERSTATES need:` +
      ` no DAG critical path, no review queue latency, no human-item load on the same reviewers, no spec-hour scheduling`,
  );
  console.log(
    "    (c) measurement demand: E1 (review-loop instrumentation) flips this link to MEASURED and unlocks calendar output; E2 prices N-out-of-support/H_sess/spec authoring",
  );
} else {
  console.log("  calendar output would emit here, with bands.");
}

// ---------------------------------------------------------------- [Q5A]
console.log("\n[Q5A] coverage — robust form (numerals demoted to illustration)");
const nOutFor50 = (PROGRAM.inSupportShare * AMENDED.nInSupport.central) / (1 - PROGRAM.inSupportShare);
console.log(
  `  for measured links to cover even 50% of tokens at inSupportShare=${PROGRAM.inSupportShare}, out-of-support items would need` +
    ` N ≈ ${f(nOutFor50, 1)} — at the measured MINIMUM (${nMin}) and absurd for larger items.`,
);
console.log(
  "  robust statement: measured links cover A MINORITY OF PROGRAM TOKENS under any plausible prior, and the",
);
console.log(
  "  in-support classification itself is unverifiable at plan time (G1 keys on declared sizing). Illustrative",
);
const covIllustration = (["opt", "central", "adv"] as Key[]).map((k) => {
  const r = results[k];
  const nIn = Math.round(r.aiItems * PROGRAM.inSupportShare);
  const nOut = r.aiItems - nIn;
  const inTok = nIn * AMENDED.nInSupport[k] * AMENDED.tokPerReqIn[k];
  const outTok = nOut * AMENDED.nOutSupport[k] * AMENDED.tokPerReqOut[k];
  return `${k}=${f((100 * inTok) / (inTok + outTok), 0)}%`;
});
console.log(`  numerals under THESE priors only: ${covIllustration.join(", ")}`);

// ---------------------------------------------------------------- [Q6]
console.log("\n[Q6] where the money is (central, amended) — and the two regimes note");
const c = results.central;
const humanRate = 80; // $/h PRIOR, illustration only
console.log(
  `  agent compute $${f(c.costUsd, 0)} vs human review+spec ${f(c.reviewHours + c.specHours, 0)} h ≈ $${f((c.reviewHours + c.specHours) * humanRate, 0)} at $${humanRate}/h` +
    ` -> compute ≈ ${f((100 * c.costUsd) / ((c.reviewHours + c.specHours) * humanRate), 1)}% of the human line`,
);
console.log(
  "  regimes note (E §5): round-2 B5's 58-347x is PER-AGENT SATURATION (one agent running 8h/day continuously);",
);
console.log(
  `  this file's x${f(results.central.reviewCapacityMultiple, 1)}-${f(results.adv.reviewCapacityMultiple, 1)} is a 140-item PROGRAM spread over ${PROGRAM.deadlineWeeks} weeks. Different denominators; both correct.`,
);
console.log("\ndone (read-only; no files written).");
