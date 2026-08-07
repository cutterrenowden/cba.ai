/**
 * UP TO THREE TOKEN SOURCES, RECONCILED.
 *
 * The harness counts every response it issued. The agent runtime publishes its
 * own end-of-session roll-up. The provider counts what it billed. They are
 * three measurements of the same thing and they do not always agree — a runtime
 * nets out calls it retried internally, a billing aggregate rounds into time
 * buckets, and a cache read is counted by all three but priced by one.
 *
 * "Reconcile the sources rather than silently choosing one" is implemented
 * literally: EVERY number goes on the record, the largest pairwise difference
 * between them goes on the record, and the reason one of them was taken goes on
 * the record. The schema refuses a reconciliation that names a chosen total
 * without a reason (`UsageReconciliationSchema`), so the silent pick is not a
 * discipline anybody has to maintain.
 *
 * ===========================================================================
 * WHICH ONE WINS, AND WHY
 * ===========================================================================
 *
 * THE PER-RESPONSE LEDGER, when it is complete and uncontaminated. It is the
 * count taken closest to the event, by the process that made the call, and it
 * needs no isolation to mean this run rather than this organisation-hour: a
 * call the harness did not make cannot be in it. It also decomposes — one row
 * per response — so a reader can check the total instead of believing it.
 *
 * THE PROVIDER FIGURE, when there is no usable ledger and the attribution
 * window is clean. It is what the organisation actually paid.
 *
 * THE RUNTIME ROLL-UP, when neither of the above is available. Single-sourced,
 * undecomposable, and recorded as such.
 *
 * A provider figure that DISAGREES with a usable ledger does not override it
 * and does not block it. Both numbers and their difference go on the record;
 * the ledger stays chosen for tokens, and cost — a different quantity, on a
 * different field, with its own `costBasis` — is where an invoice would rule.
 */
import {
  USAGE_RECONCILE_TOLERANCE,
  UsageReconciliationSchema,
  type UsageReconciliation,
} from "@cba/contracts";

export interface ReconcileInput {
  /**
   * What the harness counted from its own responses. Optional so a caller with
   * no ledger concept at all — an older producer, a hand-transcribed record —
   * reconciles exactly as it used to.
   */
  directMeasuredTotalTokens?: number | null;
  /** Whether that ledger was complete and uncontaminated. */
  directUsable?: boolean;
  /** Why the ledger may not be used, when it may not be. Quoted into the notes. */
  directRefusal?: string | null;
  /** Total the agent runtime reported. Null when it reported none. */
  agentReportedTotalTokens: number | null;
  /** Total attributed to this run from the provider. Null when unavailable. */
  adminApiTotalTokens: number | null;
  /** Whether the provider window was clean enough to be taken as this run's. */
  attributionWindowUsable: boolean;
  /** Why the provider figure is missing, when it is. Quoted into the notes. */
  adminUnavailableReason?: string | null;
}

export function reconcileUsage(input: ReconcileInput): UsageReconciliation {
  const direct = input.directMeasuredTotalTokens ?? null;
  const directUsable = input.directUsable === true && direct !== null;
  const agent = input.agentReportedTotalTokens;
  const admin = input.adminApiTotalTokens;
  const notes: string[] = [];

  const present = [direct, agent, admin].filter((total): total is number => total !== null);
  const relativeDifference = present.length >= 2 ? largestPairwiseDifference(present) : null;

  let agreement: UsageReconciliation["agreement"];
  if (present.length >= 2) {
    agreement = (relativeDifference as number) <= USAGE_RECONCILE_TOLERANCE ? "agree" : "disagree";
  } else if (present.length === 1) {
    agreement = "single_source";
  } else {
    agreement = "no_source";
  }

  let chosenTotalTokens: number | null = null;
  let chosenSource: UsageReconciliation["chosenSource"] = null;
  let chosenBecause: string | null = null;

  if (directUsable) {
    chosenTotalTokens = direct;
    chosenSource = "direct_api_response";
    chosenBecause =
      "The per-response ledger was taken: every model call this run made was counted at the response that produced it, by the process that issued it, and the capture was checked against the runtime's independently computed roll-up. It needs no attribution window, because a call this harness did not make is not in it.";
    if (admin !== null) {
      notes.push(
        input.attributionWindowUsable
          ? `The provider-side figure ${admin.toLocaleString("en-US")} was retrieved as a cross-check and is recorded beside the ledger's ${(direct as number).toLocaleString("en-US")}. It was not chosen; it describes what the organisation was billed over a time window, and the ledger describes what this run's calls consumed.`
          : `A provider-side total was retrieved and is recorded, but its window could not be attributed to this run alone. That is no longer fatal: it is an optional cross-check that failed, and the per-response ledger stands on its own.`,
      );
    } else if (input.adminUnavailableReason) {
      notes.push(
        `Provider-side cross-check unavailable: ${input.adminUnavailableReason} The measurement does not depend on it.`,
      );
    }
    if (agent !== null && Math.abs(agent - (direct as number)) > 0) {
      notes.push(
        `The runtime's own roll-up was ${agent.toLocaleString("en-US")} against the ledger's ${(direct as number).toLocaleString("en-US")}. Both are recorded; the ledger was taken because it decomposes into the individual calls that produced it and the roll-up does not.`,
      );
    }
  } else if (admin !== null && input.attributionWindowUsable) {
    chosenTotalTokens = admin;
    chosenSource = "provider_usage_export";
    chosenBecause =
      "The provider-side figure was taken: there was no usable per-response ledger, the attribution window was clean, and what the organisation was billed is the quantity this forecast predicts.";
    if (input.directRefusal) {
      notes.push(`The per-response ledger was not used: ${input.directRefusal}`);
    }
  } else if (admin !== null && !input.attributionWindowUsable) {
    chosenTotalTokens = agent;
    chosenSource = agent === null ? null : "agent_telemetry";
    chosenBecause =
      agent === null
        ? null
        : "The provider-side figure exists but its attribution window was not clean, so it describes a superset of this run, and no usable per-response ledger was built. The runtime's own figure was taken instead, and this record cannot be evidence while both stronger sources are refused.";
    notes.push(
      "A provider-side total was retrieved and is recorded, but was NOT chosen: its window could not be attributed to this run alone.",
    );
    if (input.directRefusal) {
      notes.push(`The per-response ledger was not used either: ${input.directRefusal}`);
    }
  } else if (agent !== null) {
    chosenTotalTokens = agent;
    chosenSource = "agent_telemetry";
    chosenBecause =
      "Only the agent runtime's own roll-up was available. There was no usable per-response ledger and no provider-side cross-check, so this figure is single-sourced, undecomposable, and the record says so rather than implying that something agreed with it.";
    if (input.directRefusal) {
      notes.push(`The per-response ledger was not used: ${input.directRefusal}`);
    }
    if (input.adminUnavailableReason) {
      notes.push(`Provider-side figure unavailable: ${input.adminUnavailableReason}`);
    }
  } else {
    notes.push(
      "No source produced a token count. Nothing was substituted; a record with an invented total is worse than one that says it has none.",
    );
    if (input.directRefusal) notes.push(`Per-response ledger: ${input.directRefusal}`);
    if (input.adminUnavailableReason) {
      notes.push(`Provider-side figure unavailable: ${input.adminUnavailableReason}`);
    }
  }

  if (agreement === "agree") {
    notes.push(
      `The ${present.length} available sources agree to within ${(USAGE_RECONCILE_TOLERANCE * 100).toFixed(0)}% (largest pairwise difference ${((relativeDifference as number) * 100).toFixed(2)}%).`,
    );
    if (admin === null) {
      // Said out loud, because "two sources agreed" reads as corroboration and
      // these two are not independent of each other: the ledger and the roll-up
      // are the same runtime counting the same session two ways. That catches
      // a dropped event; it cannot catch a runtime that mis-reports usage.
      notes.push(
        "Both figures come from the same agent runtime — the per-response rows and its own roll-up over them. Their agreement shows the capture has no gaps; it is NOT provider-side corroboration, and no provider-side figure was available.",
      );
    }
  } else if (agreement === "disagree") {
    notes.push(
      `The ${present.length} available sources differ by up to ${((relativeDifference as number) * 100).toFixed(1)}%. Every figure is on this record and none was discarded; the disagreement is the artifact worth keeping.`,
    );
  }

  return UsageReconciliationSchema.parse({
    ...(input.directMeasuredTotalTokens !== undefined ? { directMeasuredTotalTokens: direct } : {}),
    agentReportedTotalTokens: agent,
    adminApiTotalTokens: admin,
    agreement,
    relativeDifference,
    chosenTotalTokens,
    chosenSource,
    chosenBecause,
    ...(notes.length > 0 ? { notes } : {}),
  });
}

/**
 * The widest gap between any two of the totals present.
 *
 * Widest rather than averaged: with three sources, an average lets one
 * agreeing pair conceal a disagreeing one, and the pair worth knowing about is
 * always the worst one.
 */
function largestPairwiseDifference(totals: number[]): number {
  let worst = 0;
  for (let i = 0; i < totals.length; i += 1) {
    for (let j = i + 1; j < totals.length; j += 1) {
      const scale = Math.max(totals[i], totals[j]);
      const difference = scale === 0 ? 0 : Math.abs(totals[i] - totals[j]) / scale;
      if (difference > worst) worst = difference;
    }
  }
  return round6(worst);
}

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
