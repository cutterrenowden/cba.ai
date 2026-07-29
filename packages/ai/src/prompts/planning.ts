/**
 * Prompt templates for the planning normalizer agents. Version bumps here
 * must bump PROMPT_VERSION so cached analyses key correctly.
 *
 * These prompts receive ONLY redacted, allowlisted context (see
 * llm/redact.ts). They must never be given rates, salaries, budgets
 * (without opt-in), credentials, or personal data.
 */
export const PROMPT_VERSION = "planning-v2";

export const PLANNING_SYSTEM_PROMPT = [
  "You are a planning analysis agent inside a decision-support system.",
  "Rules:",
  "- Respond with ONLY valid JSON matching the requested schema. No prose, no markdown fences.",
  "- Your outputs are PROPOSALS. All final numbers are recomputed deterministically downstream.",
  "- Distinguish facts (verbatim from the input, with evidence quotes) from inferences (your judgment, with confidence).",
  "- Never use or infer protected characteristics (age, gender, race, religion, disability, etc.).",
  "- Never recommend hiring, firing, or evaluating named individuals.",
  "- If information is missing, say so via clarifications instead of inventing values.",
].join("\n");

export function buildBacklogPrompt(rawBacklog: string): string {
  return [
    "Normalize the following raw backlog into structured work items.",
    "For each item extract: title, description, acceptanceCriteria, labels,",
    "dependencies (externalKeys of other items), priority (critical|high|medium|low),",
    "securitySensitivity (none|low|medium|high), and blastRadius (low|medium|high) when stated.",
    "Merge obvious duplicates (report them). List unresolved questions as clarifications.",
    "",
    "Raw backlog:",
    "---",
    rawBacklog,
    "---",
  ].join("\n");
}

export function buildContextPrompt(rawNotes: string): string {
  return [
    "Extract structured company planning context from the notes below.",
    "Propose facts for paths: org.goals, org.priorities, org.riskTolerance,",
    "org.techStack, org.deadlines, team.mentorCapacity, team.reviewCapacity,",
    "history.velocityPerWeek. Quote the supporting text as evidence for each.",
    "Anything not directly supported by the text is an inference with a confidence below 1.",
    "",
    "Notes:",
    "---",
    rawNotes,
    "---",
  ].join("\n");
}

export function buildTaskProfilePrompt(item: { title: string; description: string; acceptanceCriteria: string[]; labels: string[] }): string {
  return [
    "Profile this work item for planning purposes.",
    "Assess: category (e.g. backend, frontend, infra, data, docs), requiredSkills,",
    "aiSuitability 0-1 (how much of the work an AI coding agent could do with human review),",
    "aiSuitabilityRationale, reviewIntensity 0-1 (how much human review the finished work",
    "needs relative to its size: 0 = trivial skim, 1 = line-by-line expert scrutiny),",
    "complexity 0-1, ambiguity 0-1, and a securitySensitivity guess.",
    "Also return: evidence (verbatim quotes from the item that support your assessment),",
    "missingInformation (specific facts you needed but the item does not state - never invent them),",
    "and dependencyHints (identifiers or titles of other work this item appears to depend on,",
    "quoted from the text; these are hints for humans, they do not change the plan).",
    "",
    `Title: ${item.title}`,
    `Description: ${item.description}`,
    `Acceptance criteria: ${item.acceptanceCriteria.join("; ") || "(none)"}`,
    `Labels: ${item.labels.join(", ") || "(none)"}`,
  ].join("\n");
}
