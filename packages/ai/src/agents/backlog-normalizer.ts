import { WorkItemInputSchema, type WorkItemInput } from "@cba/contracts";
import { detectProhibitedData } from "@cba/core";
import { z } from "zod";

import type { LlmClient } from "../llm/client";
import { ExtractedFactSchema, InferenceSchema } from "../llm/structured";
import { AgentOutputMetaSchema } from "../schemas";
import { buildBacklogPrompt, PLANNING_SYSTEM_PROMPT, PROMPT_VERSION } from "../prompts/planning";
import { inputHash } from "./shared";

/** What the LLM itself returns (no meta: the agent code fills that in). */
const BacklogLlmResponseSchema = z.object({
  items: z.array(WorkItemInputSchema),
  duplicates: z
    .array(z.object({ keptTitle: z.string(), droppedTitle: z.string(), reason: z.string() }))
    .default([]),
  clarifications: z.array(z.string()).default([]),
  facts: z.array(ExtractedFactSchema).default([]),
  inferences: z.array(InferenceSchema).default([]),
  confidence: z.number().min(0).max(1),
});

export const BacklogNormalizationSchema = z.object({
  meta: AgentOutputMetaSchema,
  facts: z.array(ExtractedFactSchema),
  inferences: z.array(InferenceSchema),
  result: z.object({
    items: z.array(WorkItemInputSchema),
    duplicates: z.array(
      z.object({ keptTitle: z.string(), droppedTitle: z.string(), reason: z.string() }),
    ),
    clarifications: z.array(z.string()),
    dependencyCycles: z.array(z.array(z.string())),
  }),
});
export type BacklogNormalization = z.infer<typeof BacklogNormalizationSchema>;

export async function runBacklogNormalizer(
  client: LlmClient,
  rawBacklog: string,
): Promise<BacklogNormalization> {
  const user = buildBacklogPrompt(rawBacklog);
  const { parsed } = await client.complete({
    system: PLANNING_SYSTEM_PROMPT,
    user,
    schema: BacklogLlmResponseSchema,
    // The normalizer's output scales with the backlog: every item comes
    // back as full JSON. At the client's 4096-token default, any realistic
    // backlog (a 16-item fixture, ~2.5k tokens of output per ~8 items)
    // truncates mid-JSON and fails schema validation even after the repair
    // retry — the pasted-backlog path failed outright on its first
    // real-model evaluation run (jira-eval cycle 2). 32k output covers
    // ~100-item backlogs; the timeout widens to match.
    maxTokens: 32_000,
    timeoutMs: 300_000,
  });

  // Deterministic post-processing: the LLM proposes, code decides.
  const items = assignStableKeys(parsed.items);
  const dependencyCycles = findDependencyCycles(items);

  const warnings: string[] = [];
  let requiresHumanReview = false;

  const allText = items
    .map((i) => `${i.title}\n${i.description}\n${i.acceptanceCriteria.join("\n")}`)
    .join("\n");
  const prohibited = detectProhibitedData(allText);
  if (prohibited.detected) {
    // The scan runs over NORMALIZED items — text the model may have
    // rephrased. When the raw paste is clean (e.g. "accessibility audit"
    // expanded into wording that mentions disabilities), telling the user
    // to "remove it before analysis" blames them for words they never
    // wrote (rescue RC7). The review flag stays either way; the wording
    // reflects provenance.
    const inRawInput = detectProhibitedData(rawBacklog).detected;
    warnings.push(
      inRawInput
        ? (prohibited.message ?? "Prohibited data detected in backlog text.")
        : "Protected-characteristic language appeared in the structured work items (it may come from rephrasing during normalization, not your original text). Affected plans require human review; no action is needed unless your backlog really does reference protected traits.",
    );
    requiresHumanReview = true;
  }
  if (dependencyCycles.length > 0) {
    warnings.push(
      `Dependency cycle detected: ${dependencyCycles.map((c) => c.join(" -> ")).join("; ")}`,
    );
  }

  return BacklogNormalizationSchema.parse({
    meta: {
      agent_name: "BacklogNormalizerAgent",
      prompt_version: PROMPT_VERSION,
      input_hash: inputHash(rawBacklog),
      assumptions: [],
      confidence: parsed.confidence,
      warnings,
      requires_human_review: requiresHumanReview,
    },
    facts: parsed.facts,
    inferences: parsed.inferences,
    result: {
      items,
      duplicates: parsed.duplicates,
      clarifications: parsed.clarifications,
      dependencyCycles,
    },
  });
}

/** Ensure every item has a unique externalKey (deterministic, code-owned). */
function assignStableKeys(items: WorkItemInput[]): WorkItemInput[] {
  const seen = new Set<string>();
  return items.map((item, index) => {
    let key = item.externalKey?.trim() || `ITEM-${index + 1}`;
    while (seen.has(key)) key = `${key}-dup`;
    seen.add(key);
    return { ...item, externalKey: key };
  });
}

/** DFS cycle detection over externalKey dependency edges. */
export function findDependencyCycles(items: WorkItemInput[]): string[][] {
  const byKey = new Map(items.map((i) => [i.externalKey as string, i]));
  const state = new Map<string, "visiting" | "done">();
  const cycles: string[][] = [];

  function visit(key: string, path: string[]): void {
    const current = state.get(key);
    if (current === "done") return;
    if (current === "visiting") {
      const start = path.indexOf(key);
      cycles.push([...path.slice(start), key]);
      return;
    }
    state.set(key, "visiting");
    const item = byKey.get(key);
    for (const dep of item?.dependencies ?? []) {
      if (byKey.has(dep)) visit(dep, [...path, key]);
    }
    state.set(key, "done");
  }

  for (const key of byKey.keys()) visit(key, []);
  return cycles;
}
