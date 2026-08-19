/**
 * E2 READINESS GATE — derivation script (seeded, deterministic, FREE).
 *
 * Question (owner directive, 2026-08-15): how much real E1 review-loop
 * evidence must exist before the HELD E2 mini-program meaningfully tests
 * calendar/project aggregation, rather than rediscovering that the review
 * prior is unsupported?
 *
 * Method: run the long-horizon simulator ON THE FROZEN E2 PROGRAM SHAPE
 * (imported read-only from e2-program.ts — derived, not invented) in the
 * post-E1 hypothetical (review-loop quantities labeled measured), and:
 *
 *   [R1] sigma_test = sd of ln(calendar) contributed by what E2 actually
 *        tests — rework-round draws, failures, shared-factor correlation,
 *        idiosyncratic variation, DAG/queue structure — at FIXED review
 *        service time.
 *   [R2] beta = elasticity d ln(calendar p50) / d ln(service time),
 *        measured with paired-seed runs.
 *   [R3] The gate: the review-service POSTERIOR (epistemic) contribution
 *        beta x sigma_mu must not dominate. Thresholds: 50% variance share
 *        (sigma_mu <= sigma_test/beta) and 33% share (/sqrt(2) further).
 *        Expressed as an 80% CI factor F80 = exp(1.2816 x sigma_mu_max).
 *   [R4] Posterior width -> observation count, standard lognormal
 *        arithmetic: sigma_mu = sd_ln_pop / sqrt(n) per reviewer-regime
 *        cell (iid within cell), n = (sd_ln_pop / sigma_mu_max)^2.
 *        Sensitivity over unknown true spread sd_ln in {0.3, 0.6, 1.0};
 *        cells c in {1, 2, 4}; small-n unknown-variance planning row at
 *        x1.25 (t80 vs z80 inflation at n<~10).
 *   [R5] Pre-gate demonstration: with review quantities at their honest
 *        PRIOR labels, the G8 gate refuses the E2 calendar — so what E2
 *        CAN test before the gate is exactly the simulator's ungated
 *        (calendar-free) outputs: token/cost/scope aggregation, shared-
 *        factor correlation, rework counts, N-for-real-items, integration
 *        overhead rows.
 *
 * Assumptions (stated, not hidden):
 *   A1 E2 items map to in-support size class (declared ~3h each) on this
 *      repository, one task group; human item at 16h.
 *   A2 Reviewer capacity 10 h/week, pickup latency 0.05 wk (the E2
 *      operating shape; the gate is conditional on it).
 *   A3 Review-service observations are iid WITHIN a reviewer-regime cell
 *      (reviewer x change-class); cells matter independently, so total
 *      n = c x n_per_cell. The E2 program spans ~2 such cells
 *      (feature-ish vs telemetry/test-ish changes, one reviewer pool).
 *   A4 The population per-item service scatter is held fixed in-sim
 *      (service enters as a parameter), which UNDERSTATES sigma_test
 *      slightly; that errs toward requiring MORE evidence — safe side.
 *   A5 q (review pass) and f (rework fraction) are E1-measured in the
 *      post-E1 hypothetical; their draw-level stochasticity IS included
 *      in sigma_test (E2 tests the loop, not the prior).
 *
 * Run from packages/evals:  pnpm exec tsx scripts/scratch-b/e2-readiness-gate.ts
 */
import { E2_PROGRAM } from "../../src/calibration/prototype/e2-program";
import {
  defaultParams,
  simulate,
  type SimScenario,
  type SimScenarioParams,
  type SimWorkItem,
} from "../../src/calibration/prototype/long-horizon-sim";
import { simParam } from "../../src/calibration/prototype/provenance";

const f2 = (x: number, d = 3) => x.toFixed(d);

// ---- frozen program -> simulator items (mechanical mapping) --------------
const items: SimWorkItem[] = E2_PROGRAM.items.map((it) => ({
  id: it.id,
  cls: {
    aiSuitable: it.owner === "ai",
    humanOwned: it.owner === "human",
    reviewRequired: it.reviewRequired,
    integration: it.integration,
  },
  dependencies: it.dependsOn,
  sizeClass: "in_support" as const, // A1
  taskGroup: "e2-program",
  repoId: E2_PROGRAM.repositoryId,
  ...(it.owner === "human" ? { humanEffortHours: 16 } : {}),
}));
const reviewedCount = items.filter((i) => i.cls.reviewRequired && i.cls.aiSuitable).length;

function scenarioAt(serviceHours: number, postE1: boolean): SimScenario {
  const p = defaultParams();
  const params: SimScenarioParams = {
    ...p,
    reviewServiceHoursPerItem: simParam({
      ...p.reviewServiceHoursPerItem,
      low: Math.min(p.reviewServiceHoursPerItem.low, serviceHours),
      central: serviceHours,
      high: Math.max(p.reviewServiceHoursPerItem.high, serviceHours),
      ...(postE1
        ? { provenance: "measured" as const, source: "post-E1 hypothetical (derivation fixture)" }
        : {}),
    }),
    ...(postE1
      ? {
          qReviewPass: simParam({
            ...p.qReviewPass,
            provenance: "measured",
            source: "post-E1 hypothetical",
          }),
          reworkFraction: simParam({
            ...p.reworkFraction,
            provenance: "measured",
            source: "post-E1 hypothetical",
          }),
        }
      : {}),
  };
  return {
    items,
    agents: 2,
    maxConcurrentAgents: 4,
    reviewers: { capacityHoursPerWeek: 10, pickupLatencyWeeks: 0.05 }, // A2
    humanCapacityHoursPerWeek: 40,
    deadlineWeeks: 4,
    params,
  };
}

const SEED = 424242;
const REPLICATES = 800;
const CENTRAL_SERVICE_H = 3.0; // production's benchmark = the central prior

console.log("[R0] frozen E2 program mapped:", items.length, "items,", reviewedCount, "reviewed AI items,", items.filter((i) => i.cls.integration).length, "integration,", items.filter((i) => i.cls.humanOwned).length, "human-owned");

// ---- [R1] sigma_test ------------------------------------------------------
const base = simulate(scenarioAt(CENTRAL_SERVICE_H, true), { seed: SEED, replicates: REPLICATES });
if (base.calendarWeeks.status !== "emitted") {
  throw new Error("derivation fixture must emit the calendar (post-E1 hypothetical)");
}
const sigmaTest = base.calendarWeeks.value.sdLn;
console.log(`\n[R1] sigma_test (E2-tested calendar width at fixed service time): sd ln(calendar) = ${f2(sigmaTest)}`);
console.log(`     calendar p10/p50/p90 = ${f2(base.calendarWeeks.value.p10, 2)} / ${f2(base.calendarWeeks.value.p50, 2)} / ${f2(base.calendarWeeks.value.p90, 2)} weeks`);

// ---- [R2] beta ------------------------------------------------------------
const DELTA = 0.25;
const hi = simulate(scenarioAt(CENTRAL_SERVICE_H * Math.exp(DELTA), true), { seed: SEED, replicates: 400 });
const lo = simulate(scenarioAt(CENTRAL_SERVICE_H * Math.exp(-DELTA), true), { seed: SEED, replicates: 400 });
if (hi.calendarWeeks.status !== "emitted" || lo.calendarWeeks.status !== "emitted") {
  throw new Error("beta runs must emit");
}
const beta =
  (Math.log(hi.calendarWeeks.value.p50) - Math.log(lo.calendarWeeks.value.p50)) / (2 * DELTA);
console.log(`\n[R2] beta = d ln(calendar p50) / d ln(service time) = ${f2(beta)}  (paired seeds, +/-${DELTA} in ln)`);

// ---- [R3] gate thresholds -------------------------------------------------
const z80 = 1.2816;
const sigmaMu50 = sigmaTest / beta; // review share <= 50% of calendar log-variance
const sigmaMu33 = sigmaMu50 / Math.SQRT2; // <= 33%
console.log(`\n[R3] gate on the review-service POSTERIOR width (sd of ln of the cell median):`);
console.log(`     50%-share threshold: sigma_mu <= ${f2(sigmaMu50)}  -> F80 = exp(${z80} x sigma_mu) <= ${f2(Math.exp(z80 * sigmaMu50), 2)}`);
console.log(`     33%-share threshold: sigma_mu <= ${f2(sigmaMu33)}  -> F80 <= ${f2(Math.exp(z80 * sigmaMu33), 2)}`);

// ---- [R4] posterior width -> observation count ---------------------------
console.log(`\n[R4] n per reviewer-regime cell: n = (sd_ln_pop / sigma_mu_max)^2  (iid within cell, A3)`);
console.log(`     planning row multiplies by 1.25 for unknown-variance t-inflation at small n`);
for (const share of [
  { label: "50%-share gate", sigma: sigmaMu50 },
  { label: "33%-share gate", sigma: sigmaMu33 },
]) {
  for (const sdPop of [0.3, 0.6, 1.0]) {
    const n = Math.ceil((sdPop / share.sigma) ** 2);
    const nPlan = Math.ceil(1.25 * (sdPop / share.sigma) ** 2);
    console.log(
      `     ${share.label}  sd_ln=${sdPop}: n_per_cell = ${n} (planning ${nPlan}); total for c=1/2/4 cells: ${nPlan}/${2 * nPlan}/${4 * nPlan}`,
    );
  }
}

// ---- [R5] pre-gate state --------------------------------------------------
const preGate = simulate(scenarioAt(CENTRAL_SERVICE_H, false), { seed: SEED, replicates: 200 });
console.log(`\n[R5] pre-gate (honest PRIOR labels): calendar status = ${preGate.calendarWeeks.status} — the machinery`);
console.log(`     physically refuses E2 calendar claims before E1 evidence exists. Ungated outputs E2 CAN test now:`);
console.log(`     tokens p50 = ${f2(preGate.tokens.p50 / 1e6, 2)}M  cost p50 = $${f2(preGate.costUsd.p50, 2)}  activeAgentHours p50 = ${f2(preGate.activeAgentHours.p50, 2)}`);
console.log(`     deliveredScope p50 = ${f2(preGate.deliveredScope.p50, 3)}  reworkAttemptsMean = ${f2(preGate.reworkAttemptsMean, 2)}  sharedShareOfVariance = ${f2(preGate.varianceDecomposition.sharedShareOfVariance, 3)}`);
console.log("\ndone (read-only; no files written).");
