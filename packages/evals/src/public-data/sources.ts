/**
 * PUBLIC SOFTWARE-AGENT RUN DATA — the source registry.
 *
 * ===========================================================================
 * READ THIS BEFORE USING ANYTHING IN THIS FILE
 * ===========================================================================
 *
 * EVERY entry below carries `verification: "unverified_model_knowledge"`, and
 * that is not a placeholder to be edited away. It is the accurate state:
 * these entries were populated from a language model's recollection of the
 * projects, and NOT ONE of them has been checked against the artifact it
 * describes. Licences change, dataset cards are revised, and a field that was
 * published in one release is dropped in the next.
 *
 * The consequence is enforced rather than described:
 *
 *   `sourceIsImportable` returns FALSE for every source here, because it
 *   requires `licence.verification === "verified_from_primary_source"`. No
 *   adapter can run. `adapterStatus` is `blocked` on all of them, and the
 *   contract refuses `implemented` without a verified licence.
 *
 * So this registry is, today, a RESEARCH PLAN with a verification gate in
 * front of it — not a dataset. `VERIFICATION_STEPS` below is the exact list of
 * what a human (or a pass authorised to make network requests) must read to
 * lift the gate on each source.
 *
 * ===========================================================================
 * WHY IT WAS NOT VERIFIED IN THIS PASS
 * ===========================================================================
 *
 * The pass that produced this file was run under an explicit cost-safety
 * instruction forbidding paid web-search requests alongside benchmark agents,
 * evaluator sessions and Admin API calls. Retrieving a licence file and a
 * dataset card is a network round trip that the instruction covers, so the
 * fields that would have come from those documents were left in the state that
 * says nobody read them. Recording a licence from memory and calling it
 * verified would have been the exact provenance failure this whole subsystem
 * exists to prevent — and it would have been invisible, because a recalled
 * MIT licence looks identical to a read one.
 *
 * ===========================================================================
 * THREE RULES THIS REGISTRY ENCODES
 * ===========================================================================
 *
 * 1. NO LEADERBOARD AGGREGATE BECOMES A PER-TASK LABEL. Sources that publish
 *    cost or tokens only as a mean over a benchmark carry `aggregate_only`,
 *    and `availabilityYieldsPerTaskValue` rejects it. `aider-polyglot-
 *    leaderboard` is in the registry SPECIFICALLY as the worked example of a
 *    source that is real, useful to a human, and unusable as a label.
 *
 * 2. A DIFFERENT AGENT IS A DIFFERENT QUANTITY. `evidenceTier` separates
 *    `public_same_agent` from `public_different_agent`, and the calibration
 *    dataset weights them differently. A SWE-agent trajectory and a Claude
 *    Code session differ in scaffold, stopping rule, tool surface and caching
 *    policy; pooling them would be pooling four confounds.
 *
 * 3. AN ABSENT FIELD STAYS ABSENT. `fieldAvailability` must name every field
 *    in `PUBLIC_DATA_FIELDS`; the contract rejects an entry that omits one.
 *    "Unknown" is a value, and it is different from "absent".
 */
import {
  PublicDataSourceSchema,
  sourceImportBlockers,
  sourceIsImportable,
  type PublicDataSource,
} from "@cba/contracts";

/**
 * The state every field in this file is in. Named once so a future pass that
 * verifies a source changes a constant reference to a literal and cannot
 * accidentally mark the rest verified along with it.
 */
const UNVERIFIED = "unverified_model_knowledge" as const;

const sources: PublicDataSource[] = [
  PublicDataSourceSchema.parse({
    id: "swe-bench",
    name: "SWE-bench",
    url: "https://github.com/SWE-bench/SWE-bench",
    paperUrl: "https://arxiv.org/abs/2310.06770",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
      notes: [
        "The harness repository and the task dataset may carry different licences, and the dataset is distributed separately. Both must be read before anything is imported.",
      ],
    },
    agentFramework: "not-agent-specific",
    modelIds: [],
    // The benchmark itself is a task set, not an agent run. Tier is assigned
    // by the SUBMISSION that ran it, which is why this entry can never be a
    // source of runs on its own.
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "absent",
      total_tokens: "absent",
      token_categories: "absent",
      cost: "absent",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "absent",
      caching_configuration: "absent",
      retry_or_stopping_policy: "absent",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "SWE-bench is a TASK SET, not a set of runs. It supplies repository, commit and issue text and carries no token, cost or timing outcome for anything. It is registered because it is the join key other sources' runs point at, and it is blocked because importing it would add task metadata with no observation attached.",
    notes: [
      "Useful as the task-side join: a run from another source names a SWE-bench instance id, and this is where the repository and base commit for that id live.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "swe-bench-verified",
    name: "SWE-bench Verified",
    url: "https://openai.com/index/introducing-swe-bench-verified/",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
    },
    agentFramework: "not-agent-specific",
    modelIds: [],
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "absent",
      total_tokens: "absent",
      token_categories: "absent",
      cost: "absent",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "absent",
      caching_configuration: "absent",
      retry_or_stopping_policy: "absent",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Same reason as swe-bench: a human-validated task subset, not a set of runs. Registered because a run that names a Verified instance is a better-specified task than one that names an unfiltered instance, and that distinction matters when a forecast error is attributed to task ambiguity.",
  }),

  PublicDataSourceSchema.parse({
    id: "swe-bench-experiments",
    name: "SWE-bench experiments (submission logs and trajectories)",
    url: "https://github.com/SWE-bench/experiments",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
      notes: [
        "Submissions come from many groups. A repository-level licence may not cover every contributed trajectory directory, and per-submission terms have to be checked before a specific submission is imported.",
      ],
    },
    agentFramework: "many",
    modelIds: [],
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "per_task",
      total_tokens: "unknown",
      token_categories: "unknown",
      cost: "unknown",
      elapsed_time: "unknown",
      agent_hours: "absent",
      turn_count: "unknown",
      tool_configuration: "run_configuration",
      caching_configuration: "unknown",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "per_task",
      repeated_executions_of_same_task: "unknown",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "The highest-value source in this registry and the one whose per-submission licensing and per-field availability most need reading before anything is taken from it. Token accounting differs between submissions; several publish resolution status and a trajectory with no usage at all.",
    notes: [
      "This is where per-task trajectories for leaderboard submissions live. If any source in this registry turns out to carry per-task token counts for a large number of tasks, it is this one.",
      "Verification must be per submission, not per repository: 'the repo is MIT' does not establish that a contributed directory is.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "swe-agent",
    name: "SWE-agent",
    url: "https://github.com/SWE-agent/SWE-agent",
    paperUrl: "https://arxiv.org/abs/2405.15793",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
    },
    agentFramework: "swe-agent",
    modelIds: [],
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "per_task",
      total_tokens: "unknown",
      token_categories: "unknown",
      cost: "unknown",
      elapsed_time: "unknown",
      agent_hours: "absent",
      turn_count: "per_task",
      tool_configuration: "run_configuration",
      caching_configuration: "unknown",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "per_task",
      repeated_executions_of_same_task: "unknown",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Licence and per-field availability unverified. Structurally the closest public analogue to this harness — a scaffolded agent editing a real repository at a pinned commit — but a DIFFERENT scaffold with a different tool surface and stopping rule, so its runs are a weak prior and never a same-agent observation.",
    notes: [
      "Agent-hours in the sense this harness means (summed session wall-clock) is not something SWE-agent publishes. Turn counts are the closest available quantity and are a different unit.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "openhands",
    name: "OpenHands (evaluation outputs)",
    url: "https://github.com/All-Hands-AI/OpenHands",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
    },
    agentFramework: "openhands",
    modelIds: [],
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "per_task",
      total_tokens: "unknown",
      token_categories: "unknown",
      cost: "unknown",
      elapsed_time: "unknown",
      agent_hours: "absent",
      turn_count: "unknown",
      tool_configuration: "run_configuration",
      caching_configuration: "unknown",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "unknown",
      repeated_executions_of_same_task: "unknown",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Licence and the shape of published evaluation output both unverified. Some OpenHands evaluation runs are reported to carry an accumulated cost per instance, which would make it one of the few public sources with a per-task money figure — that is precisely the claim that must be checked rather than assumed.",
  }),

  PublicDataSourceSchema.parse({
    id: "aider-polyglot-leaderboard",
    name: "Aider polyglot benchmark leaderboard",
    url: "https://aider.chat/docs/leaderboards/",
    license: {
      identifier: "unverified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: UNVERIFIED,
    },
    agentFramework: "aider",
    modelIds: [],
    evidenceTier: "public_different_agent",
    fieldAvailability: {
      task_identifier: "absent",
      repository: "absent",
      commit: "absent",
      task_description: "absent",
      success_status: "aggregate_only",
      total_tokens: "aggregate_only",
      token_categories: "absent",
      cost: "aggregate_only",
      elapsed_time: "aggregate_only",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "run_configuration",
      caching_configuration: "run_configuration",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: UNVERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "PERMANENTLY blocked, and not for want of verification: this source publishes cost and success as an AGGREGATE over a benchmark suite. Dividing a suite total by a task count produces a number for every task and a measurement of none, and a calibration fitted to it would be fitted to the suite's task mix rather than to any driver. It is registered as the worked example of the aggregate rule.",
    notes: [
      "Genuinely useful to a human comparing models. Unusable as a per-task label, which is a different question.",
    ],
  }),
];

export const PUBLIC_DATA_SOURCES: readonly PublicDataSource[] = sources;

export function publicDataSource(id: string): PublicDataSource {
  const found = PUBLIC_DATA_SOURCES.find((source) => source.id === id);
  if (!found) throw new Error(`unknown public data source "${id}"`);
  return found;
}

/** Sources an adapter may read from. Empty today, by design and not by omission. */
export function importableSources(): PublicDataSource[] {
  return PUBLIC_DATA_SOURCES.filter(sourceIsImportable);
}

// ---------------------------------------------------------------------------
// The verification gate
// ---------------------------------------------------------------------------

export interface VerificationStep {
  sourceId: string;
  /** The document to read. A primary artifact, never a summary of one. */
  url: string;
  /** What reading it establishes. */
  establishes: string;
}

/**
 * Exactly what has to be read to lift the gate.
 *
 * Written as URLs and questions rather than as "verify the licence", because
 * the person doing this months from now needs to know WHICH file and WHICH
 * question, and because a checklist that cannot be executed without judgement
 * gets skipped.
 */
export const VERIFICATION_STEPS: readonly VerificationStep[] = [
  {
    sourceId: "swe-bench",
    url: "https://github.com/SWE-bench/SWE-bench/blob/main/LICENSE",
    establishes: "the harness repository's licence, and whether it covers the task dataset or only the code",
  },
  {
    sourceId: "swe-bench",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench",
    establishes: "the DATASET card's licence and its stated terms of reuse, which may differ from the code repository's",
  },
  {
    sourceId: "swe-bench-verified",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified",
    establishes: "the Verified subset's licence and how its task filtering is described",
  },
  {
    sourceId: "swe-bench-experiments",
    url: "https://github.com/SWE-bench/experiments/blob/main/LICENSE",
    establishes: "the repository licence, and whether contributed per-submission directories are covered by it",
  },
  {
    sourceId: "swe-bench-experiments",
    url: "https://github.com/SWE-bench/experiments",
    establishes:
      "which submissions publish per-task token usage at all, and in which field; this is the field-availability question that decides whether the source is usable for calibration or only for success rates",
  },
  {
    sourceId: "swe-agent",
    url: "https://github.com/SWE-agent/SWE-agent/blob/main/LICENSE",
    establishes: "the licence covering the scaffold and any trajectories distributed with it",
  },
  {
    sourceId: "openhands",
    url: "https://github.com/All-Hands-AI/OpenHands/blob/main/LICENSE",
    establishes: "the licence covering the framework and its published evaluation outputs",
  },
  {
    sourceId: "openhands",
    url: "https://github.com/All-Hands-AI/OpenHands/tree/main/evaluation",
    establishes:
      "whether evaluation output carries a per-instance token or cost figure, and whether caching was enabled for the published runs",
  },
];

export function verificationStepsFor(sourceId: string): VerificationStep[] {
  return VERIFICATION_STEPS.filter((step) => step.sourceId === sourceId);
}

// ---------------------------------------------------------------------------
// The registry's own status report
// ---------------------------------------------------------------------------

export interface RegistryStatus {
  sourceCount: number;
  importableCount: number;
  blockedCount: number;
  /** Per source, the reasons nothing may be imported from it yet. */
  blockers: Array<{ sourceId: string; reasons: string[] }>;
  /** What this registry may be used to claim, today. */
  claim: string;
}

export function registryStatus(): RegistryStatus {
  const blockers = PUBLIC_DATA_SOURCES.map((source) => ({
    sourceId: source.id,
    reasons: [
      ...sourceImportBlockers(source),
      ...(source.adapterBlockedReason ? [source.adapterBlockedReason] : []),
    ],
  }));
  const importable = importableSources().length;
  return {
    sourceCount: PUBLIC_DATA_SOURCES.length,
    importableCount: importable,
    blockedCount: PUBLIC_DATA_SOURCES.length - importable,
    blockers,
    claim:
      importable === 0
        ? "No public source in this registry has been verified against its primary artifact, so no public run has been imported and no public data contributes to any calibration. The registry is a research plan with a verification gate, not a dataset."
        : `${importable} source(s) verified and importable. Public runs remain a weak prior: they are weighted below locally measured same-agent runs and are never pooled with them.`,
  };
}
