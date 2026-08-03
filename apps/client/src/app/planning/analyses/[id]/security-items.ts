import type { AnalysisResponse, PublicExecutionPlan } from "@cba/contracts";

import { humanOwnedByReason } from "./human-ownership";

/**
 * Items this analysis treats as security-sensitive: the profiler's own
 * findings, plus anything a candidate plan keeps human-owned under the AI
 * usage policy.
 *
 * The policy set is read from the ENGINE's canonical reason, not from
 * `policyReroutedPacketIds` alone: that list records only work AI would
 * otherwise have built, so a restricted item that also scores low on AI
 * suitability was invisible here.
 */
export function securityLabeledIds(analysis: AnalysisResponse): Set<string> {
  const ids = new Set<string>();
  for (const finding of analysis.sensitivityFindings ?? []) ids.add(finding.key);
  for (const candidate of analysis.scenarioSet.candidates) {
    for (const id of humanOwnedByReason(candidate).policy_restricted) ids.add(id);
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
