import type { AnalysisResponse, PublicExecutionPlan } from "@cba/contracts";

/**
 * Items this analysis treats as security-sensitive: the profiler's own
 * findings, plus anything a candidate plan's policy reroute kept
 * human-owned.
 */
export function securityLabeledIds(analysis: AnalysisResponse): Set<string> {
  const ids = new Set<string>();
  for (const finding of analysis.sensitivityFindings ?? []) ids.add(finding.key);
  for (const candidate of analysis.scenarioSet.candidates) {
    for (const id of candidate.policyReroutedPacketIds ?? []) ids.add(id);
  }
  return ids;
}

/**
 * Security-labeled items the RECOMMENDED plan does not deliver.
 *
 * The engine's policy statements ("kept human-owned under the AI usage
 * policy") are analysis-level and describe every plan that INCLUDES the
 * item. On a reduced-scope recommendation that defers it, those sentences
 * read as "a person is doing it" while the hero says it is not being
 * delivered at all — the page telling two stories about the same item
 * (adversarial review). Surfaces that repeat the policy statement use this
 * to say which one applies here.
 */
export function deferredSecurityIds(
  analysis: AnalysisResponse,
  plan: PublicExecutionPlan | null,
): string[] {
  if (!plan || plan.scopePct >= 1) return [];
  const security = securityLabeledIds(analysis);
  return (plan.deferredPacketIds ?? []).filter((id) => security.has(id));
}
