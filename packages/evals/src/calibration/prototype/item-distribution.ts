/**
 * INTEGRATION CONTRACT: short-horizon forecast -> long-horizon simulator.
 *
 * The round-2 interface objection (E's B4) said the aggregator must consume
 * the short-horizon model's per-item envelope instead of carrying its own
 * idiosyncratic lognormal on totals. This file is that contract, defined
 * from the CONSUMER side: the types `long-horizon-sim.ts` accepts per work
 * item, and a typed adapter stub to be implemented once Agent A's
 * `short-horizon.ts` lands (deliberately NOT imported here — the two
 * prototypes are being built concurrently and this contract must not
 * depend on in-flight code).
 *
 * Semantics the simulator guarantees for an injected item:
 *  - the distribution is AUTHORITATIVE: the simulator's internal per-item
 *    priors (size class, integration multiplier, measured anchors, pFail
 *    scenario param) do NOT apply to that item;
 *  - shared factors (regime / repo / group) multiply the item only where
 *    `sharedFactorKeys` names them, and are drawn by the simulator with
 *    its usual once-per-replicate / once-per-repo / once-per-group
 *    structure — the short-horizon side supplies only the IDIOSYNCRATIC
 *    width, so the idio/shared decomposition stays honest;
 *  - tokens and active-hours share one idiosyncratic draw per attempt
 *    (they co-move through burn in the measured corpus);
 *  - every link's provenance flows into the G8 gate: a prior/policy link
 *    `affects`-ing a gated output blocks that output exactly like a
 *    prior scenario parameter — injected links are not sweepable at the
 *    aggregator level, so they gate structurally on provenance alone.
 */
import type { SimProvenance } from "./provenance";

/** Lognormal in ln-space: value = exp(mu) x sharedFactors x exp(sigmaIdio·z). */
export interface LnDistribution {
  mu: number;
  /** IDIOSYNCRATIC width only — shared widths live in the simulator. */
  sigmaIdio: number;
}

/** Shared factors an item may subscribe to. */
export type SharedFactorKey = "regime" | `repo:${string}` | `group:${string}`;

export type GatedOutputKey = "calendarWeeks" | "totalDeliveryCostUsd";

/** Provenance of one forecast link, and which gated outputs it constrains. */
export interface LinkProvenance {
  key: string;
  provenance: SimProvenance;
  source: string;
  affects: GatedOutputKey[];
}

export interface FailureBranch {
  /** P(first attempt fails outright; consumption kept, scope lost). */
  pFail: number;
  provenance: SimProvenance;
  source: string;
}

/** What the long-horizon simulator consumes per work item. */
export interface ItemDistribution {
  /** Tokens of one FIRST attempt (rework scales it by the rework fraction). */
  tokensLn: LnDistribution;
  /** Active agent-hours of one first attempt. */
  activeHoursLn: LnDistribution;
  sharedFactorKeys: SharedFactorKey[];
  failure: FailureBranch;
  /** Provenance per link; prior/policy links trip the G8 gate. */
  links: LinkProvenance[];
}

/**
 * Minimal STRUCTURAL view of what the short-horizon prototype forecasts
 * for one item. Kept structural on purpose: this file must not import
 * `./short-horizon` (in flight, Agent A). When the adapter is implemented
 * the parameter type can be tightened to A's exported forecast type —
 * the fields below are the ones the contract needs from it.
 */
export interface ShortHorizonForecastLike {
  /** Median first-attempt implementation tokens. */
  tokensP50: number;
  /** Idiosyncratic sd of ln(tokens) (within-group; NOT the deployment band). */
  tokensSigmaIdio: number;
  /** Median first-attempt active agent-hours. */
  activeHoursP50: number;
  /** Idiosyncratic sd of ln(hours). */
  activeHoursSigmaIdio: number;
  /** Per-link provenance as the short-horizon model reports it. */
  links: LinkProvenance[];
  failure: FailureBranch;
}

/**
 * ADAPTER STUB — typed signature only, awaiting Agent A's short-horizon
 * prototype. Implementation notes for whoever wires it: mu = ln(P50)
 * (lognormal median), sharedFactorKeys from the item's repo/group plus
 * "regime" always, links passed through unchanged (provenance must NOT be
 * upgraded in adaptation — an adapter that relabels a prior as derived is
 * the exact laundering G8 exists to stop).
 */
export function fromShortHorizonForecast(
  forecast: ShortHorizonForecastLike,
  item: { repoId: string; taskGroup: string },
): ItemDistribution {
  void forecast;
  void item;
  throw new Error(
    "fromShortHorizonForecast is a stub: implement once the short-horizon prototype (Agent A) lands. See the header for wiring rules.",
  );
}
