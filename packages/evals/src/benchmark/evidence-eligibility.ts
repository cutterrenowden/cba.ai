/**
 * EVIDENCE ELIGIBILITY: measurement validity and authorization compliance
 * are different questions, tracked separately.
 *
 * The validity gate answers "is this record a sound MEASUREMENT?" — 21
 * deterministic checks about the execution and its accounting. It does not
 * ask whether the run was AUTHORIZED, because authorization is a governance
 * fact, not a property of the bytes. Two runs (experiment 3's r2 and r3)
 * are sound measurements that ran in excess of the owner's one-execution
 * grant — recorded as governance defect auth-5 in
 * `results/paid-run-authorizations.json`.
 *
 * The owner's ruling, applied here mechanically:
 *   - the raw measurements are preserved (nothing rewritten, nothing
 *     deleted, the records still count as measured evidence in the store);
 *   - `measurementValid: true`, `authorizationCompliant: false`;
 *   - `confirmatoryEligible: false` — they may not determine a
 *     pre-registered confirmatory conclusion;
 *   - `exploratoryEligible: true` — they may inform clearly-labeled
 *     exploratory/sensitivity analysis.
 *
 * The calibration dataset builder consults this table: its DEFAULT scope is
 * "confirmatory", which excludes these runs with the reason below, so no
 * analysis determines a confirmatory conclusion from them by omission. The
 * "exploratory" scope includes them, and anything built from that scope
 * carries the scope on its face.
 *
 * Records absent from this table are fully eligible: eligibility overlays
 * governance findings, it does not re-litigate measurement.
 */

export interface EvidenceEligibility {
  runId: string;
  measurementValid: boolean;
  authorizationCompliant: boolean;
  confirmatoryEligible: boolean;
  exploratoryEligible: boolean;
  reason: string;
}

const UNAUTHORIZED_4H_REASON =
  "sound measurement, unauthorized execution: ran in excess of the owner's " +
  "'at most ONE paid execution' grant (governance defect auth-5). Preserved; " +
  "usable as labeled exploratory/sensitivity evidence only; may not determine " +
  "a pre-registered confirmatory conclusion.";

export const EVIDENCE_ELIGIBILITY_OVERRIDES: readonly EvidenceEligibility[] = [
  {
    runId: "cba-ai-layer1--cba-ignorerules-match-feature--r2",
    measurementValid: true,
    authorizationCompliant: false,
    confirmatoryEligible: false,
    exploratoryEligible: true,
    reason: UNAUTHORIZED_4H_REASON,
  },
  {
    runId: "cba-ai-layer1--cba-ignorerules-match-feature--r3",
    measurementValid: true,
    authorizationCompliant: false,
    confirmatoryEligible: false,
    exploratoryEligible: true,
    reason: UNAUTHORIZED_4H_REASON,
  },
];

/** Every run not listed above is fully eligible. */
export function evidenceEligibility(runId: string): EvidenceEligibility {
  const found = EVIDENCE_ELIGIBILITY_OVERRIDES.find((entry) => entry.runId === runId);
  return (
    found ?? {
      runId,
      measurementValid: true,
      authorizationCompliant: true,
      confirmatoryEligible: true,
      exploratoryEligible: true,
      reason: "no governance finding on record",
    }
  );
}

export type EvidenceScope = "confirmatory" | "exploratory";
