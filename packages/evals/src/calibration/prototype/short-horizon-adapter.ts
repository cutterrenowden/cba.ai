/**
 * REAL ADAPTER: short-horizon forecast -> long-horizon ItemDistribution.
 *
 * Implements the `fromShortHorizonForecast` seam that item-distribution.ts
 * defines as a stub (B's file is untouched, per its own header: "the
 * parameter type can be tightened to A's exported forecast type" — this
 * sibling module is that tightening).
 *
 * CONTRACT RULES HONORED (item-distribution.ts header + coordinator):
 *
 * 1. `sigmaIdio` carries ONLY the idiosyncratic width. The short-horizon
 *    forecast now exports its width decomposition (`sigmaComponents`):
 *      - group mode: placement is resolved into the center by the task's
 *        own measured median, so idioLn (within-group sd, 1+1/k widened)
 *        is the whole predictive width and NO group/repo shared factor is
 *        subscribed — subscribing one would double-count placement the
 *        measurement already resolved.
 *      - prior mode: idioLn is the bare within-group sd; the placement
 *        width (between-group) maps to `group:`/`repo:` sharedFactorKeys
 *        and is DRAWN BY THE SIMULATOR with its own measured widths. The
 *        adapter never copies placement width into sigmaIdio.
 *      - "regime" is subscribed in EVERY mode: no corpus measurement
 *        resolves regime drift (effective n=1 regime; G3).
 *
 * 2. Provenance maps CONSERVATIVELY, never upgraded:
 *      - tokens-side links: "measured" only in group mode (a direct
 *        statistic of measured runs); "prior" in prior/type mode.
 *      - the hours link is "derived" AT BEST even in group mode (latency
 *        law composition; out-of-group hours skill is E-contested), and
 *        "prior" in prior/type mode — a prior-mode item therefore refuses
 *        any calendar built on it (verified by test, B's gate pattern).
 *      - the pricing link is "derived": the list table is an explicit
 *        versioned INPUT verified to reproduce every recorded cost to
 *        <=$0.0014 (E round-1 Ruling 1) — evidence-backed, but not a
 *        measurement of future prices. (Contrast: the consumer's human
 *        rate card is "policy". The gate outcome for totalDeliveryCostUsd
 *        is unaffected today: the consumer's own structural candidates —
 *        spec authoring, human rate — still refuse it.)
 *      - the failure branch is "prior": zero failures in n eligible runs
 *        gives only a rule-of-three UPPER BOUND, which is used as a
 *        conservative point value, not a measured rate.
 *
 * 3. The forecast's success-conditional interval semantics survive: the
 *    simulator's failure branch keeps consumption and loses scope, which
 *    is exactly the short-horizon position (failure priced by pSuccess,
 *    consumption bounded above by the interval).
 *
 * KNOWN EXPRESSIVITY GAPS (documented, not forced into the contract):
 * see the overnight report §7 — (a) the contract carries no equivalent of
 * `domainWarnings`/divergence-gate state, so a fired short-horizon gate
 * only widens... it cannot mark the item "contested" to the aggregator;
 * (b) hours and tokens share one idio draw in the simulator while the
 * short-horizon model gives them different idio widths — both are carried,
 * but their correlation is the simulator's 1.0, not measured.
 */
import type {
  FailureBranch,
  ItemDistribution,
  LinkProvenance,
  SharedFactorKey,
} from "./item-distribution";
import type { ShortHorizonForecast } from "./short-horizon";

export function fromShortHorizonForecast(
  forecast: ShortHorizonForecast,
  item: { repoId: string; taskGroup: string },
): ItemDistribution {
  const mode = forecast.basis.mode;
  const grouped = mode === "group";

  const sharedFactorKeys: SharedFactorKey[] = ["regime"];
  if (!grouped) {
    // Placement is unresolved: the simulator's repo/group factors carry it.
    sharedFactorKeys.push(`repo:${item.repoId}`, `group:${item.taskGroup}`);
  }

  // Never upgrade: measured only where the center is the task's own
  // measured median; hours derived at best; everything prior in prior mode.
  const tokensProvenance = grouped ? "measured" : "prior";
  const hoursProvenance = grouped ? "derived" : "prior";

  const links: LinkProvenance[] = [
    {
      key: "nReq",
      provenance: tokensProvenance,
      source: `short-horizon N_req (${mode} mode, ${forecast.basis.trainRuns} train runs, corpus ${forecast.basis.corpusVersion ?? "?"})`,
      affects: ["calendarWeeks", "totalDeliveryCostUsd"],
    },
    {
      key: "tokensPerAttempt",
      provenance: tokensProvenance,
      source: `short-horizon floor+budget chain (${mode} mode; regime ${forecast.regimeId})`,
      affects: ["totalDeliveryCostUsd"],
    },
    {
      key: "activeHoursPerAttempt",
      provenance: hoursProvenance,
      source:
        "short-horizon latency law (derived at best: out-of-group hours skill contested, E round-3)",
      affects: ["calendarWeeks"],
    },
    {
      key: "pricingSnapshot",
      provenance: "derived",
      source: `${forecast.pricingId} (corpus-verified to <=$0.0014/run, E round-1 Ruling 1; input, not a future-price measurement)`,
      affects: ["totalDeliveryCostUsd"],
    },
  ];

  const failure: FailureBranch = {
    pFail: forecast.pSuccess.failureProbUpperBound95,
    provenance: "prior",
    source:
      forecast.pSuccess.observedFailures === 0
        ? `rule-of-three 95% upper bound (${forecast.pSuccess.observedSuccesses} successes, 0 failures) used as conservative point — NOT a measured rate`
        : `observed ${forecast.pSuccess.observedFailures}/${forecast.pSuccess.observedSuccesses + forecast.pSuccess.observedFailures} failure rate (still prior-grade at this n)`,
  };

  return {
    tokensLn: {
      mu: Math.log(forecast.tokens.p50),
      sigmaIdio: forecast.sigmaComponents.tokens.idioLn,
    },
    activeHoursLn: {
      mu: Math.log(forecast.activeHours.p50),
      sigmaIdio: forecast.sigmaComponents.activeHours.idioLn,
    },
    sharedFactorKeys,
    failure,
    links,
  };
}
