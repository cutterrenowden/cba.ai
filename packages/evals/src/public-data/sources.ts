/**
 * PUBLIC SOFTWARE-AGENT RUN DATA — the source registry.
 *
 * ===========================================================================
 * VERIFIED 2026-08-05. NOTHING IS IMPORTABLE, AND NOW WE KNOW WHY.
 * ===========================================================================
 *
 * Every source below was checked against its own licence file, dataset card,
 * repository listing or leaderboard page. The URLs read are in
 * `VERIFICATION_STEPS` and the findings are in each entry's `notes`.
 *
 * The result: SIX sources verified, ZERO importable, ZERO records imported.
 * That is a real finding rather than an unfinished job, and it corrected three
 * material errors in the recollection this registry was first populated from:
 *
 *   - `swe-bench-experiments` was recorded as the highest-value source, with
 *     per-task token usage "unknown". It has NO LICENCE AT ALL (the GitHub API
 *     reports `license: null`) and publishes no standardised per-task token
 *     field. Trajectories yes; token labels no.
 *   - `swe-agent` was recorded as publishing per-task trajectories. Its
 *     `trajectories/` directory is a placeholder: a README and an empty
 *     `demonstrations/`. The scaffold is MIT; the repository publishes no runs.
 *   - `openhands` was recorded as possibly carrying a per-instance accumulated
 *     cost. Its `main` no longer has an `evaluation/` directory at all, and its
 *     README does not mention SWE-bench or an evaluation harness.
 *
 * Three of six wrong, all three in the direction of "there is more data here
 * than there is". That is the whole argument for the gate.
 *
 * ===========================================================================
 * THE TWO INDEPENDENT REASONS A SOURCE IS BLOCKED
 * ===========================================================================
 *
 * LICENCE. A permissive licence on a repository of CODE says nothing about the
 * DATA distributed beside or under it. SWE-bench's harness is MIT; its dataset
 * card on Hugging Face declares no licence in its card metadata at all, so the
 * terms under which the task data may be redistributed or used to calibrate a
 * commercial forecast are unestablished. Unestablished is not permissive.
 *
 * CONTENT. Even a freely licensed source is unusable if it does not publish
 * the quantity being calibrated. `sourceIsImportable` therefore requires both,
 * and is defined as "no blockers" so the predicate and its explanation cannot
 * drift apart.
 *
 * ===========================================================================
 * THE AGGREGATE RULE, NOW WITH A VERIFIED EXAMPLE
 * ===========================================================================
 *
 * The Aider polyglot leaderboard publishes a single cost figure per model over
 * all 225 test cases, and prompt/completion tokens as totals. Confirmed by
 * reading the page. Dividing that by 225 would produce a number for every task
 * and a measurement of none, so the source is PERMANENTLY blocked rather than
 * blocked pending verification.
 */
import {
  PublicDataSourceSchema,
  sourceImportBlockers,
  sourceIsImportable,
  type PublicDataSource,
} from "@cba/contracts";

/** Read from the artifact itself on the date in `VERIFIED_ON`. */
const VERIFIED = "verified_from_primary_source" as const;
/** Read from the source's own published documentation rather than the artifact. */
const DOCUMENTED = "stated_by_source_documentation" as const;

export const VERIFIED_ON = "2026-08-05";

const sources: PublicDataSource[] = [
  PublicDataSourceSchema.parse({
    id: "swe-bench",
    name: "SWE-bench",
    url: "https://github.com/SWE-bench/SWE-bench",
    paperUrl: "https://arxiv.org/abs/2310.06770",
    license: {
      identifier: "MIT (code repository) / UNDECLARED (dataset)",
      url: "https://github.com/SWE-bench/SWE-bench/blob/main/LICENSE",
      // The CODE licence is MIT and was read. The DATA licence does not exist:
      // the Hugging Face dataset card carries no licence in its metadata and
      // the API returns no `cardData.license`. Reuse terms for the task data
      // are therefore unestablished, and unestablished is not permissive.
      permitsReuse: null,
      requiresAttribution: true,
      verification: VERIFIED,
      notes: [
        'Repository LICENSE read: MIT, "Copyright (c) 2023 Carlos E Jimenez, John Yang, Alexander Wettig, Shunyu Yao, Kexin Pei, Ofir Press, Karthik R Narasimhan".',
        "Hugging Face dataset card (princeton-nlp/SWE-bench) declares NO licence: neither YAML front matter nor the API's cardData carries one. The MIT licence covers the harness code, not the task data distributed separately.",
      ],
    },
    agentFramework: "not-agent-specific",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Verified against the dataset card: twelve columns, none of them a token,
    // cost, timing or trajectory field.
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
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Two independent blockers, both verified. (1) The dataset carries no declared licence, so redistribution and calibration terms are unestablished. (2) It is a TASK SET: the row schema is instance_id, patch, repo, base_commit, hints_text, created_at, test_patch, problem_statement, version, environment_setup_commit, FAIL_TO_PASS, PASS_TO_PASS. No token, cost, timing or trajectory field exists to import.",
    notes: [
      "Useful as the task-side join key: a run published elsewhere names a SWE-bench instance id, and this is where the repository and base commit for that id live. That use reads structure, not outcomes, and still needs the licence question answered.",
      "21,527 rows across dev (225) / test (2,290) / train (19,000).",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "swe-bench-verified",
    name: "SWE-bench Verified",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified",
    paperUrl: "https://openai.com/index/introducing-swe-bench-verified/",
    license: {
      identifier: "UNDECLARED",
      url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified",
      permitsReuse: null,
      requiresAttribution: null,
      verification: VERIFIED,
      notes: [
        "Dataset card read: the YAML front matter declares dataset_info and splits, and carries no licence field.",
      ],
    },
    agentFramework: "not-agent-specific",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Thirteen features, verified from the card. Same shape as SWE-bench plus
    // `difficulty`; still no outcome quantity of any kind.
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
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Same two blockers as swe-bench, both verified: no declared licence, and a 500-row task set with no token, cost or timing field. Its one addition over SWE-bench is a human-assigned `difficulty` label, which is a task property and not an outcome.",
    notes: [
      "500 test rows. The `difficulty` column would be genuinely useful as a task-complexity covariate if the licence question were ever settled.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "swe-bench-experiments",
    name: "SWE-bench experiments (leaderboard submission logs and trajectories)",
    url: "https://github.com/SWE-bench/experiments",
    license: {
      identifier: "NONE",
      permitsReuse: false,
      requiresAttribution: null,
      verification: VERIFIED,
      notes: [
        "The GitHub API reports `license: null` for this repository, and no LICENSE file exists at the repository root (raw fetch returns 404). Absent a licence, default copyright applies and the contributed submissions are not redistributable.",
      ],
    },
    agentFramework: "many",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Verified from the repository README. A submission directory holds
    // all_preds.jsonl, metadata.yaml, README.md, trajs/ and logs/. Trajectories
    // are REQUIRED of submitters; a per-task token or cost field is not.
    fieldAvailability: {
      task_identifier: "per_task",
      repository: "per_task",
      commit: "per_task",
      task_description: "per_task",
      success_status: "per_task",
      total_tokens: "absent",
      token_categories: "absent",
      cost: "absent",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "run_configuration",
      caching_configuration: "absent",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "per_task",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "This was recorded as the highest-value source in the registry and reading it corrected that. It has NO LICENCE (GitHub API: license null, no LICENSE file), so nothing in it may be redistributed or used to calibrate a commercial forecast. And the submission format — all_preds.jsonl, metadata.yaml, README.md, trajs/, logs/ — mandates reasoning traces but no standardised per-task token, cost or timing field, so even a licensed import would produce no token label.",
    notes: [
      "Submissions are organised as evaluation/<split>/<date>_<model>/ across lite, verified, multimodal, multilingual and test.",
      "Individual submissions may embed usage inside their own trajectory format. That would be a per-submission import with per-submission licensing, not a source-level one, and it is not what this entry describes.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "swe-agent",
    name: "SWE-agent",
    url: "https://github.com/SWE-agent/SWE-agent",
    paperUrl: "https://arxiv.org/abs/2405.15793",
    license: {
      identifier: "MIT",
      url: "https://github.com/SWE-agent/SWE-agent/blob/main/LICENSE",
      permitsReuse: true,
      requiresAttribution: true,
      verification: VERIFIED,
      notes: [
        'LICENSE read: MIT, "Copyright (c) 2024 John Yang, Carlos E. Jimenez, Alexander Wettig, Shunyu Yao, Karthik Narasimhan, Ofir Press".',
        "This licence is genuinely permissive and genuinely irrelevant to the blocker: it covers a scaffold, and the repository publishes no runs.",
      ],
    },
    agentFramework: "swe-agent",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Verified from the repository listing: `trajectories/` holds a 291-byte
    // README and an empty `demonstrations/`. No committed run outputs.
    fieldAvailability: {
      task_identifier: "absent",
      repository: "absent",
      commit: "absent",
      task_description: "absent",
      success_status: "absent",
      total_tokens: "absent",
      token_categories: "absent",
      cost: "absent",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "run_configuration",
      caching_configuration: "absent",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "The licence is MIT and verified — and there is nothing to import under it. The `trajectories/` directory is a placeholder: a README and an empty `demonstrations/`. SWE-agent publishes a scaffold, not a corpus of runs. This is the source that proves a licence-only importability check would be wrong, because it passes the licence test and has no data.",
    notes: [
      "Structurally the closest public analogue to this harness — a scaffolded agent editing a real repository at a pinned commit — and still a DIFFERENT scaffold with a different tool surface and stopping rule. Even with runs it would be public_different_agent, never same-agent.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "openhands",
    name: "OpenHands",
    url: "https://github.com/All-Hands-AI/OpenHands",
    license: {
      identifier: "MIT",
      url: "https://github.com/All-Hands-AI/OpenHands/blob/main/LICENSE",
      permitsReuse: true,
      requiresAttribution: true,
      verification: VERIFIED,
      notes: [
        'LICENSE read: "The MIT License (MIT)", "Copyright © 2025 OpenHands contributors".',
      ],
    },
    agentFramework: "openhands",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Verified from the repository listing at v1.9.0: no `evaluation/`
    // directory at the top level, and the README describes a self-hosted agent
    // control centre with no mention of SWE-bench or an evaluation harness.
    fieldAvailability: {
      task_identifier: "absent",
      repository: "absent",
      commit: "absent",
      task_description: "absent",
      success_status: "absent",
      total_tokens: "absent",
      token_categories: "absent",
      cost: "absent",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "run_configuration",
      caching_configuration: "absent",
      retry_or_stopping_policy: "absent",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "Licence MIT and verified; no published run outputs to apply it to. The registry previously recorded that OpenHands evaluation output 'is reported to carry an accumulated cost per instance' — the current main (v1.9.0) has no evaluation directory at all and its README does not mention SWE-bench or evaluation. Whatever was true of an earlier layout, there is nothing at the verified URL to import today.",
    notes: [
      "The verification step that pointed at /tree/main/evaluation now returns 404. The step is kept, with this finding beside it, because a URL that stopped resolving is itself the answer.",
      "If OpenHands evaluation outputs exist in a tagged release or a separate repository, that is a new source with its own id and its own licence question, not a revision of this entry.",
    ],
  }),

  PublicDataSourceSchema.parse({
    id: "aider-polyglot-leaderboard",
    name: "Aider polyglot benchmark leaderboard",
    url: "https://aider.chat/docs/leaderboards/",
    license: {
      identifier: "UNDECLARED",
      permitsReuse: null,
      requiresAttribution: null,
      verification: VERIFIED,
      notes: [
        "Page read: it credits Paul Gauthier as author and states no licence or terms for the leaderboard data.",
      ],
    },
    agentFramework: "aider",
    modelIds: [],
    evidenceTier: "public_different_agent",
    // Verified from the page: one cost figure per model over all 225 test
    // cases, and prompt/completion tokens as totals. No per-task rows, no
    // downloadable trajectories.
    fieldAvailability: {
      task_identifier: "absent",
      repository: "absent",
      commit: "absent",
      task_description: "absent",
      success_status: "aggregate_only",
      total_tokens: "aggregate_only",
      token_categories: "aggregate_only",
      cost: "aggregate_only",
      elapsed_time: "absent",
      agent_hours: "absent",
      turn_count: "absent",
      tool_configuration: "run_configuration",
      caching_configuration: "run_configuration",
      retry_or_stopping_policy: "run_configuration",
      raw_trajectories: "absent",
      repeated_executions_of_same_task: "absent",
    },
    metadataVerification: VERIFIED,
    adapterStatus: "blocked",
    adapterBlockedReason:
      "PERMANENTLY blocked, and now verified rather than assumed. The page publishes one cost figure per model across all 225 test cases (e.g. $29.08 for one entry) with prompt and completion tokens as totals. Dividing a suite total by a task count produces a number for every task and a measurement of none, so a calibration fitted to it would be fitted to the suite's task mix rather than to any driver. It additionally declares no licence.",
    notes: [
      "Genuinely useful to a human comparing models on cost. Unusable as a per-task label, which is a different question and the only one this registry asks.",
    ],
  }),
];

export const PUBLIC_DATA_SOURCES: readonly PublicDataSource[] = sources;

export function publicDataSource(id: string): PublicDataSource {
  const found = PUBLIC_DATA_SOURCES.find((source) => source.id === id);
  if (!found) throw new Error(`unknown public data source "${id}"`);
  return found;
}

/** Sources an adapter may read from. Empty, and now for verified reasons. */
export function importableSources(): PublicDataSource[] {
  return PUBLIC_DATA_SOURCES.filter(sourceIsImportable);
}

// ---------------------------------------------------------------------------
// What was read
// ---------------------------------------------------------------------------

export interface VerificationStep {
  sourceId: string;
  /** The document read. A primary artifact, never a summary of one. */
  url: string;
  /** What reading it established. */
  establishes: string;
  /** What it actually said. */
  finding: string;
}

/**
 * The documents read on `VERIFIED_ON`, and what each one said.
 *
 * Kept as findings rather than as a to-do list, because the next person's
 * question is not "what should I check" but "what did it say last time, and
 * has it changed". A URL that stopped resolving is recorded as such.
 */
export const VERIFICATION_STEPS: readonly VerificationStep[] = [
  {
    sourceId: "swe-bench",
    url: "https://github.com/SWE-bench/SWE-bench/blob/main/LICENSE",
    establishes: "the harness repository's licence",
    finding:
      "MIT, Copyright (c) 2023 Carlos E Jimenez, John Yang, Alexander Wettig, Shunyu Yao, Kexin Pei, Ofir Press, Karthik R Narasimhan. Covers the code.",
  },
  {
    sourceId: "swe-bench",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench",
    establishes: "the DATASET's licence and row schema, which may differ from the code repository's",
    finding:
      "No licence declared, in the card or in the API's cardData. Twelve columns; none is a token, cost, timing or trajectory field. 21,527 rows.",
  },
  {
    sourceId: "swe-bench-verified",
    url: "https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified/raw/main/README.md",
    establishes: "the Verified subset's licence and row schema",
    finding:
      "No licence field in the YAML front matter. Thirteen features (SWE-bench's twelve plus `difficulty`), 500 test rows, no token, cost or timing field.",
  },
  {
    sourceId: "swe-bench-experiments",
    url: "https://api.github.com/repos/SWE-bench/experiments",
    establishes: "whether the repository carries a licence at all",
    finding: "`license` is null. No LICENSE file exists at the root (raw fetch 404).",
  },
  {
    sourceId: "swe-bench-experiments",
    url: "https://github.com/SWE-bench/experiments",
    establishes: "which fields a submission publishes per task",
    finding:
      "A submission holds all_preds.jsonl (or preds.json), metadata.yaml, README.md, trajs/ and logs/. Reasoning traces are required per instance; no per-task token, cost or timing field is part of the format.",
  },
  {
    sourceId: "swe-agent",
    url: "https://github.com/SWE-agent/SWE-agent/blob/main/LICENSE",
    establishes: "the licence covering the scaffold and anything distributed with it",
    finding:
      "MIT, Copyright (c) 2024 John Yang, Carlos E. Jimenez, Alexander Wettig, Shunyu Yao, Karthik Narasimhan, Ofir Press.",
  },
  {
    sourceId: "swe-agent",
    url: "https://api.github.com/repos/SWE-agent/SWE-agent/contents/trajectories",
    establishes: "whether the repository actually publishes trajectories",
    finding:
      "It does not. The directory holds a 291-byte README and an empty `demonstrations/` subdirectory.",
  },
  {
    sourceId: "openhands",
    url: "https://github.com/All-Hands-AI/OpenHands/blob/main/LICENSE",
    establishes: "the licence covering the framework and anything published with it",
    finding: 'The MIT License (MIT), Copyright © 2025 OpenHands contributors.',
  },
  {
    sourceId: "openhands",
    url: "https://github.com/All-Hands-AI/OpenHands/tree/main/evaluation",
    establishes:
      "whether evaluation output carries a per-instance token or cost figure, and whether caching was enabled for published runs",
    finding:
      "404. There is no evaluation directory on main (v1.9.0), and the README describes a self-hosted agent control centre with no mention of SWE-bench or an evaluation harness.",
  },
  {
    sourceId: "aider-polyglot-leaderboard",
    url: "https://aider.chat/docs/leaderboards/",
    establishes: "whether cost and tokens are published per task or only in aggregate",
    finding:
      "Aggregate only: one cost figure per model across all 225 test cases, with prompt and completion tokens as totals. No per-task rows or downloadable trajectories. No licence stated.",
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
  verifiedCount: number;
  importableCount: number;
  blockedCount: number;
  /** Per source, the reasons nothing may be imported from it. */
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
  const verified = PUBLIC_DATA_SOURCES.filter(
    (source) =>
      source.license.verification === VERIFIED || source.license.verification === DOCUMENTED,
  ).length;

  return {
    sourceCount: PUBLIC_DATA_SOURCES.length,
    verifiedCount: verified,
    importableCount: importable,
    blockedCount: PUBLIC_DATA_SOURCES.length - importable,
    blockers,
    claim:
      importable === 0
        ? `All ${verified} registered source(s) were checked against their primary artifacts on ${VERIFIED_ON}, and none is importable. Two publish task sets with no outcome fields and no declared dataset licence; one has no licence at all and no per-task token field; two are permissively licensed and publish no runs; one publishes cost only as a suite aggregate. No public run has been imported and no public data contributes to any calibration.`
        : `${importable} source(s) verified and importable. Public runs remain a weak prior: they are weighted below locally measured same-agent runs and are never pooled with them.`,
  };
}
