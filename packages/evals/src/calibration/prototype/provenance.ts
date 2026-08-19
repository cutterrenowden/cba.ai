/**
 * Provenance-carrying parameters and the G8 PRIOR-PROVENANCE GATE for the
 * long-horizon simulator prototype.
 *
 * ISOLATED PROTOTYPE. Nothing here is exposed to production or customers;
 * no production code imports this directory. (Same discipline as
 * `../index.ts`: NOTHING HERE IS APPLIED.)
 *
 * THE RULE THIS ENCODES (round 4b, E's structural amendment, accepted):
 * the one failure the guardrail stack could not prevent was a
 * gate-compliant plan built on an optimistic review prior — at 0.5 review
 * h/item every feasibility check passes and no measurement contradicts the
 * prior. Labeling discipline does not survive an owner deadline, so the
 * rule is enforced structurally, DRIVER_INTEGRITY-style: while an output's
 * BINDING-CONSTRAINT parameter carries provenance "prior" or "policy",
 * that output is REFUSED — the engine returns a feasibility screen and a
 * measurement demand instead of a number.
 *
 * TWO WAYS A PARAMETER BINDS, AND WHY BOTH EXIST:
 *
 *  - SENSITIVITY: a one-at-a-time sweep of the parameter across its own
 *    declared range moves the output's P50 by at least
 *    `BINDING_IMPACT_RATIO`.
 *  - STRUCTURAL: the parameter is on the output's declared
 *    structural-candidate list and binds REGARDLESS of its declared range.
 *    This is the defense E's attack made necessary: an author can narrow a
 *    prior's range until the sensitivity sweep goes quiet, and a narrowed
 *    prior is still a prior — NARROWING IS NOT MEASURING. Review service
 *    time is structurally binding for any calendar whatever range its
 *    author typed.
 */

export type SimProvenance = "measured" | "derived" | "prior" | "policy";

/** A scenario parameter: a declared range plus where the range came from. */
export interface SimParam {
  key: string;
  label: string;
  /** Declared range. A point prior repeats the value; it stays a prior. */
  low: number;
  central: number;
  high: number;
  provenance: SimProvenance;
  /** The measurement, benchmark or decision behind the range. */
  source: string;
}

export function simParam(input: SimParam): SimParam {
  if (!(input.low <= input.central && input.central <= input.high)) {
    throw new Error(`simParam ${input.key}: range out of order`);
  }
  return input;
}

/** Sweep P50-output ratio at which a parameter counts as binding. */
export const BINDING_IMPACT_RATIO = 1.25;

export interface BindingParameterReport {
  key: string;
  label: string;
  provenance: SimProvenance;
  /** P50(high)/P50(low) under the one-at-a-time sweep. */
  impactRatio: number;
  /** Why it binds (or "none" when it does not). */
  binding: "sensitivity" | "structural" | "structural+sensitivity" | "none";
  /** Stated when a structural candidate declared a suspiciously flat range. */
  note?: string;
}

export interface FeasibilityScreen {
  reviewDemandHoursPerWeek: { low: number; central: number; high: number };
  declaredReviewCapacityHoursPerWeek: number;
  capacityMultiple: { low: number; central: number; high: number };
  /** What this screen leaves out — it UNDERSTATES calendar need. */
  understatements: string[];
}

export interface GateRefusal {
  output: "calendarWeeks" | "totalDeliveryCostUsd";
  reason: string;
  /** Every analyzed parameter, ranked by impact; the blockers are flagged. */
  bindingParameters: BindingParameterReport[];
  feasibilityScreen: FeasibilityScreen;
  /** What to measure to unlock the output (E1/E2 mapping). */
  measurementDemand: string[];
}

/**
 * An explicit, recorded acknowledgment of a POLICY parameter — an owner
 * accepting a decision (a rate card, a risk dial) as theirs. Acceptance is
 * NOT measurement and never substitutes for it: it unlocks POLICY blockers
 * only. A "prior" is unmeasured uncertainty about the world and can only be
 * retired by an observation; accepting one would be exactly the laundering
 * G8 exists to stop, so acceptances naming prior parameters are ignored.
 *
 * Why this exists (E's overnight code review, FIX-REQUIRED): the human
 * rate card is structurally binding for totalDeliveryCostUsd and is
 * legitimately a decision — without an acceptance path the output was
 * permanently unemittable, which conflates "unmeasured uncertainty" with
 * "explicit decision". The two are different failure modes and get
 * different unlocks: priors -> measurement (E1/E2), policy -> recorded
 * acceptance.
 */
export interface PolicyAcceptance {
  /** The policy parameter's key (e.g. "humanHourlyRateUsd"). */
  key: string;
  /** Who accepted it — recorded in the emitted output. */
  acceptedBy: string;
  note?: string;
}

export type Gated<T> =
  | {
      status: "emitted";
      value: T;
      /** Policy acceptances actually applied to unlock this output. */
      acceptedPolicies: PolicyAcceptance[];
    }
  | { status: "refused"; refusal: GateRefusal };

/**
 * The gate itself. An output is refused while ANY of its binding
 * parameters carries provenance "prior", or "policy" without a recorded
 * acceptance. "derived" passes only if what it derives from is measured —
 * the caller asserts that by labeling; this prototype treats "derived" as
 * non-blocking and documents the assumption.
 */
export function gateOutput<T>(
  output: GateRefusal["output"],
  reports: BindingParameterReport[],
  screen: FeasibilityScreen,
  measurementDemand: string[],
  compute: () => T,
  acceptances: PolicyAcceptance[] = [],
): Gated<T> {
  const acceptanceFor = (key: string) => acceptances.find((a) => a.key === key);
  const blockers = reports.filter(
    (r) =>
      r.binding !== "none" &&
      (r.provenance === "prior" ||
        (r.provenance === "policy" && acceptanceFor(r.key) === undefined)),
  );
  if (blockers.length > 0) {
    return {
      status: "refused",
      refusal: {
        output,
        reason:
          `${output} refused: binding-constraint parameter${blockers.length === 1 ? "" : "s"} ` +
          blockers.map((b) => `"${b.key}" (${b.provenance}, ${b.binding})`).join(", ") +
          ` ${blockers.length === 1 ? "is" : "are"} unresolved. A prior is unlocked only by a measurement (never by narrowing, never by acceptance); a policy only by a recorded owner acceptance.`,
        bindingParameters: reports,
        feasibilityScreen: screen,
        measurementDemand,
      },
    };
  }
  // Record the acceptances that actually unlocked something, so the
  // emitted output carries who owned each policy decision.
  const applied = acceptances.filter((a) =>
    reports.some(
      (r) => r.key === a.key && r.binding !== "none" && r.provenance === "policy",
    ),
  );
  return { status: "emitted", value: compute(), acceptedPolicies: applied };
}
