import type { PublicExecutionPlan } from "@cba/contracts";

const CAPACITY_WAIT_WARNING = /resource wait|reviewer-bound|resource contention/i;

/**
 * The engine's stored pricing-staleness warnings ("Model pricing snapshot
 * is stale (fetched 2026-07-10T…)…" / "Model pricing unavailable…"). The
 * analysis page filters these out of the warning list because the pricing
 * banner is the single home for that fact (audit BL-19) — the stored
 * warning both duplicates it and prints a raw ISO timestamp.
 */
const PRICING_STALENESS_WARNING = /^Model pricing (snapshot is stale|unavailable)/i;

export function isPricingStalenessWarning(warning: string): boolean {
  return PRICING_STALENESS_WARNING.test(warning);
}

export function isCapacityWaitWarning(warning: string): boolean {
  return CAPACITY_WAIT_WARNING.test(warning);
}

/**
 * Short per-card wait marker (audit ux-c2-05): the full caveat — wait time
 * is queueing for constrained roles, in addition to task dependencies —
 * now lives once in the Scenario-routes intro, so each affected card
 * carries only a compact marker instead of repeating two sentences and a
 * capacity-board link five times per page.
 *
 * Driven by the engine's typed wait facts, not by matching warning prose:
 * the regex path put "Includes capacity wait time" on every card of every
 * plan whose warnings happened to mention review capacity, including plans
 * with no wait in the schedule at all. `capacityWait` is absent on payloads
 * stored before the signal existed, so those fall back to the schedule's own
 * per-item wait flags.
 */
export function capacityWaitNotice(plan: PublicExecutionPlan): string | undefined {
  const wait = plan.capacityWait;
  if (wait) {
    // Driven by the WAITS, not by `reviewerBound`. The two are different
    // facts since reviewer-bound became a counterfactual: a plan on a
    // dependency chain can be entirely limited by review capacity and still
    // contain no wait at all (review sits on the critical path instead of
    // queueing), and "includes capacity wait time" would then be describing
    // time the schedule does not contain.
    if (wait.reviewWaitingPacketCount > 0) return "Includes capacity wait time.";
    if (wait.waitingPacketCount > 0) {
      return "Includes capacity wait time from competing resource demand.";
    }
    return undefined;
  }

  if (plan.warnings.some(isCapacityWaitWarning)) {
    return "Includes capacity wait time.";
  }
  if (plan.schedule.some((entry) => entry.waitedForResources)) {
    return "Includes capacity wait time from competing resource demand.";
  }
  return undefined;
}

/**
 * Per-term assumptions glossary (audit ux-c2-04 / MB-13): only define the
 * terms the visible assumption rows actually use. The AI-cost line carries
 * "retry factor … from model reliability …" and the token figures; the
 * coordination line carries "k=…". An analysis whose recommended route
 * uses no AI gets no AI-cost row — and must not get AI-cost definitions.
 */
export function assumptionGlossaryTerms(texts: string[]): string[] {
  const joined = texts.join("\n");
  const terms: string[] = [];
  if (/retry factor/i.test(joined)) {
    terms.push(
      "retry factor — extra generation attempts priced in (1 ÷ model reliability)",
    );
  }
  if (/model reliability/i.test(joined)) {
    terms.push(
      "model reliability — the assumed share of agent output usable without a retry",
    );
  }
  if (/\bk=/.test(joined)) {
    terms.push("k — the coordination-cost constant applied per pair of collaborators");
  }
  if (/\d+k in \/ \d+k out/i.test(joined)) {
    terms.push("30k / 15k — thousands of tokens");
  }
  return terms;
}
