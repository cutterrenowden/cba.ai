/**
 * TWO TOKEN SOURCES, RECONCILED.
 *
 * The agent runtime counts its own tokens. The provider counts the tokens it
 * billed. They are different measurements of the same thing and they do not
 * always agree — a runtime accumulates per-message usage across retries it
 * handled internally, a billing aggregate rounds into time buckets, and a
 * cache read is counted by both but priced by one.
 *
 * "Reconcile the two sources rather than silently choosing one" is implemented
 * literally: BOTH numbers go on the record, the relative difference between
 * them goes on the record, and the reason one of them was taken goes on the
 * record. The schema refuses a reconciliation that names a chosen total
 * without a reason (`UsageReconciliationSchema`), so the silent pick is not a
 * discipline anybody has to maintain.
 *
 * WHICH ONE WINS, AND WHY
 *
 * The provider figure, when the attribution window is clean. It is what the
 * organisation actually paid, and the forecast this harness exists to check is
 * a forecast of money. When the window is NOT clean the provider figure
 * describes a superset of this run, so it is recorded and not chosen — and the
 * envelope's blockers stop the record becoming evidence in that case anyway.
 */
import {
  USAGE_RECONCILE_TOLERANCE,
  UsageReconciliationSchema,
  type UsageReconciliation,
} from "@cba/contracts";

export interface ReconcileInput {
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
  const agent = input.agentReportedTotalTokens;
  const admin = input.adminApiTotalTokens;
  const notes: string[] = [];

  const bothPresent = agent !== null && admin !== null;
  const relativeDifference = bothPresent
    ? Math.max(agent, admin) === 0
      ? 0
      : round6(Math.abs(agent - admin) / Math.max(agent, admin))
    : null;

  let agreement: UsageReconciliation["agreement"];
  if (bothPresent) {
    agreement = (relativeDifference as number) <= USAGE_RECONCILE_TOLERANCE ? "agree" : "disagree";
  } else if (agent !== null || admin !== null) {
    agreement = "single_source";
  } else {
    agreement = "no_source";
  }

  let chosenTotalTokens: number | null = null;
  let chosenSource: UsageReconciliation["chosenSource"] = null;
  let chosenBecause: string | null = null;

  if (admin !== null && input.attributionWindowUsable) {
    chosenTotalTokens = admin;
    chosenSource = "provider_usage_export";
    chosenBecause =
      "The provider-side figure was taken: the attribution window was clean, and what the organisation was billed is the quantity this forecast predicts.";
    if (agreement === "disagree") {
      notes.push(
        `The agent runtime reported ${(agent as number).toLocaleString("en-US")} tokens against the provider's ${admin.toLocaleString("en-US")} — a relative difference of ${((relativeDifference as number) * 100).toFixed(1)}%. Both figures are on this record; the provider figure was chosen and the runtime figure was NOT discarded.`,
      );
    }
  } else if (admin !== null && !input.attributionWindowUsable) {
    chosenTotalTokens = agent;
    chosenSource = agent === null ? null : "agent_telemetry";
    chosenBecause =
      agent === null
        ? null
        : "The provider-side figure exists but its attribution window was not clean, so it describes a superset of this run. The runtime's own figure was taken instead, and this record cannot be evidence while the window is refused.";
    notes.push(
      "A provider-side total was retrieved and is recorded, but was NOT chosen: its window could not be attributed to this run alone.",
    );
  } else if (agent !== null) {
    chosenTotalTokens = agent;
    chosenSource = "agent_telemetry";
    chosenBecause =
      "Only the agent runtime reported usage. The provider-side cross-check was unavailable, so this figure is single-sourced and the record says so rather than implying two sources agreed.";
    if (input.adminUnavailableReason) {
      notes.push(`Provider-side figure unavailable: ${input.adminUnavailableReason}`);
    }
  } else {
    notes.push(
      "Neither the agent runtime nor the provider produced a token count. Nothing was substituted; a record with an invented total is worse than one that says it has none.",
    );
    if (input.adminUnavailableReason) {
      notes.push(`Provider-side figure unavailable: ${input.adminUnavailableReason}`);
    }
  }

  if (agreement === "agree") {
    notes.push(
      `The two sources agree to within ${(USAGE_RECONCILE_TOLERANCE * 100).toFixed(0)}% (measured difference ${((relativeDifference as number) * 100).toFixed(2)}%).`,
    );
  }

  return UsageReconciliationSchema.parse({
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

function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
