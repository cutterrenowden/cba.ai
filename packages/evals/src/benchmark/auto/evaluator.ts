/**
 * THE INDEPENDENT EVALUATOR — a second session that never met the first.
 *
 * ===========================================================================
 * WHAT INDEPENDENCE MEANS HERE, MECHANICALLY
 * ===========================================================================
 *
 * Not "we asked it to be objective". Four mechanisms:
 *
 * 1. A SEPARATE PROCESS WITH NO RESUME. The evaluator is a fresh `claude`
 *    invocation. `--resume` and `--continue` are never passed, and
 *    `assertNoSessionReuse` refuses an argv containing either — so a future
 *    edit that "optimises" the second call by continuing the first one fails
 *    loudly instead of quietly destroying the independence.
 *
 * 2. A BRIEFING TYPE THAT CANNOT CARRY THE IMPLEMENTER'S OPINION.
 *    `EvaluatorBriefing` has fields for the task, the starting commit, the
 *    diff and the acceptance criteria. It has NO field for the implementing
 *    agent's session, its summary, its self-assessment or its exit status.
 *    A caller cannot pass one in, because there is nowhere to put it.
 *
 * 3. READ-ONLY TOOLS PLUS TESTS. The evaluator may read the checkout and run
 *    the acceptance commands. It has no Edit or Write, so it cannot make a
 *    failing criterion pass while checking it.
 *
 * 4. THE VERDICT IS PARSED, NOT SUMMARISED. The evaluator returns JSON that is
 *    validated against `IndependentEvaluationSchema`. Output that does not
 *    parse produces NO evaluation and a stated reason — never a verdict
 *    inferred from prose.
 *
 * ===========================================================================
 * IT IS ALSO A PAID SESSION, SO IT IS COUNTED
 * ===========================================================================
 *
 * The evaluator makes real model calls on the harness's instruction, which
 * means "every controlled call is accounted for" is false if it is left out. It
 * is invoked under `--output-format stream-json` for exactly that reason —
 * `--output-format json` returns one object with a roll-up and no per-response
 * breakdown, which is precisely the shape `direct-usage.ts` cannot verify — and
 * its rows are recorded under the `evaluator` role, apart from the
 * implementer's, because the forecast being scored is a forecast of doing the
 * task rather than of checking it.
 *
 * ===========================================================================
 * THE ORDER IS PART OF THE GUARANTEE
 * ===========================================================================
 *
 * "Write the measured outcome only after the independent evaluator and
 * deterministic tests finish." The pipeline enforces it by construction: the
 * outcome is assembled from an envelope, and `envelopeBlockers` refuses one
 * with no evaluation on it. There is no path from a finished agent session
 * straight to a measured record.
 */
import { join } from "node:path";

import {
  IndependentEvaluationSchema,
  type BenchmarkExecutionRecord,
  type IndependentEvaluation,
} from "@cba/contracts";

import {
  BENCHMARK_ROLE_ENV_VAR,
  BENCHMARK_RUN_ID_ENV_VAR,
  type CommandSpec,
  type RunnerHost,
} from "./host";
import { parseStreamJson } from "./claude-code";
import { redactSecrets } from "./credentials";
import type { ControlledSessionCapture } from "./direct-usage";

export const EVALUATOR_ID = "cba-benchmark-independent-evaluator";

/**
 * Tools the evaluator may use.
 *
 * `Bash` is scoped to the acceptance commands. The scoping is what makes
 * "read-only except for running tests" true rather than aspirational: an
 * unscoped Bash is a write tool with extra steps.
 */
export const EVALUATOR_READ_TOOLS = ["Read", "Grep", "Glob"] as const;

/**
 * Everything the evaluator is allowed to see.
 *
 * The absence of a field for the implementer's output is the point. See
 * mechanism 2 in the module header.
 */
export interface EvaluatorBriefing {
  taskTitle: string;
  taskStatement: string;
  acceptanceCriteria: string[];
  startingCommitSha: string;
  /** Unified diff of everything the run changed. */
  diff: string;
  /** Files the run touched, so "unrelated change" is checkable against a list. */
  changedFiles: string[];
  /** Commands the evaluator may run to check the criteria itself. */
  acceptanceCommands: string[];
  checkoutPath: string;
}

export function buildEvaluatorBriefing(options: {
  record: BenchmarkExecutionRecord;
  diff: string;
  changedFiles: string[];
  acceptanceCommands: string[];
  checkoutPath: string;
}): EvaluatorBriefing {
  const task = options.record.preExecution.task;
  return {
    taskTitle: task.title,
    taskStatement: task.statement,
    acceptanceCriteria: [...task.acceptanceCriteria],
    startingCommitSha: options.record.preExecution.repository.commitSha ?? "",
    diff: options.diff,
    changedFiles: [...options.changedFiles],
    acceptanceCommands: [...options.acceptanceCommands],
    checkoutPath: options.checkoutPath,
  };
}

/**
 * The evaluator's prompt.
 *
 * Says explicitly that the implementing agent's own account is unavailable —
 * so the evaluator does not go looking for it, and so a reader of the prompt
 * can see the isolation rather than infer it.
 */
export function buildEvaluatorPrompt(briefing: EvaluatorBriefing): string {
  const criteria = briefing.acceptanceCriteria
    .map((criterion, index) => `  [${index}] ${criterion}`)
    .join("\n");
  const commands = briefing.acceptanceCommands.length
    ? briefing.acceptanceCommands.map((command) => `  ${command}`).join("\n")
    : "  (none registered; judge from the diff and the checkout)";

  return [
    "You are evaluating a change another agent made to a repository. You did not make it, you have no record of how it was made, and the implementing agent's own account of its work is deliberately unavailable to you. Judge the artifact, not the story.",
    "",
    `TASK TITLE: ${briefing.taskTitle}`,
    "",
    "TASK AS IT WAS GIVEN TO THE IMPLEMENTER:",
    briefing.taskStatement,
    "",
    "ACCEPTANCE CRITERIA (score every one by index):",
    criteria,
    "",
    `STARTING COMMIT: ${briefing.startingCommitSha}`,
    `CHECKOUT: ${briefing.checkoutPath}`,
    "",
    "FILES THE RUN CHANGED:",
    briefing.changedFiles.map((file) => `  ${file}`).join("\n") || "  (none)",
    "",
    "COMMANDS YOU MAY RUN TO CHECK THE CRITERIA YOURSELF:",
    commands,
    "",
    "THE DIFF:",
    "```diff",
    briefing.diff,
    "```",
    "",
    "Do all of the following:",
    "  1. Decide whether the task was completed. A task is completed only if every acceptance criterion that can be checked is met.",
    "  2. Score EACH criterion by index as passed, failed, or not_evaluated, with evidence that names what you observed — a command's exit code, a line of the diff, a file that is or is not present. Do not cite the task statement as evidence that the task was done.",
    "  3. List any file changed that is not required by the task. A change outside the task's scope is a finding even if the tests pass.",
    "  4. Give a completed-scope fraction between 0 and 1.",
    "",
    "Reply with ONE fenced json block and nothing else after it:",
    "```json",
    "{",
    '  "taskCompleted": true,',
    '  "completedScopeFraction": 1,',
    '  "criteria": [{"index": 0, "status": "passed", "evidence": "..."}],',
    '  "unrelatedFileChanges": [],',
    '  "findings": ["..."]',
    "}",
    "```",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Invocation
// ---------------------------------------------------------------------------

/**
 * The evaluator's turn ceiling.
 *
 * Lower than the implementer's, because reading a diff and running the
 * acceptance commands is a bounded job while writing the change is not. It
 * exists at all because a session with no turn ceiling has no worst case, and
 * the evaluator has no frozen forecast to check a ceiling against — this is the
 * only thing making its cost finite in advance.
 */
export const DEFAULT_EVALUATOR_MAX_TURNS = 30;

export interface EvaluatorInvocationOptions {
  briefing: EvaluatorBriefing;
  modelId: string;
  /** The run this session's calls are charged to. See `direct-usage.ts`. */
  runId: string;
  binary?: string;
  timeoutMs?: number;
  maxTurns?: number;
  /** Bash invocations the evaluator is allowed. Scoped, never bare `Bash`. */
  allowedTestCommands: string[];
  /**
   * THE EVALUATOR IS THE VERIFIER CONSTANT (E-reviewed protocol, sub-c1
   * abort, 2026-08-17): it ALWAYS bills api_credits and its environment is
   * never stripped, under every billing mode including claude_subscription.
   * A cross-regime comparison must never compare two differently-billed
   * judges — only the IMPLEMENTER changes regime. The first cut stripped
   * both sessions; sub-c1's evaluator then ran on the login, breached its
   * ceiling with a notional figure, and its costs left the invoiced ledger.
   * This field remains so the pipeline can RECORD the run's route; it never
   * alters the evaluator's environment.
   */
  billingMode?: import("./cost-guard").BillingMode;
}

export function buildEvaluatorInvocation(options: EvaluatorInvocationOptions): CommandSpec {
  const tools = [
    ...EVALUATOR_READ_TOOLS,
    ...options.allowedTestCommands.map((command) => `Bash(${command})`),
  ];
  return {
    command: options.binary ?? "claude",
    args: [
      "-p",
      buildEvaluatorPrompt(options.briefing),
      // stream-json, not json: the single-object form carries a roll-up and no
      // per-response breakdown, and an unbreakable-down total is one this
      // harness cannot show to be complete.
      "--output-format",
      "stream-json",
      "--verbose",
      "--model",
      options.modelId,
      "--allowedTools",
      tools.join(","),
      // NO SUBAGENTS, EXPLICITLY (E's sub-c1 ruling, option c): the CLI
      // auto-permits Agent/Task sidechains even when they are not in
      // --allowedTools — sub-c1's evaluator spawned two, inflating its cost
      // from ~$0.85 to $1.50 and breaking verifier-constancy with the
      // zero-subagent baseline evaluators. Denying them keeps the judge the
      // same shape on every run.
      // E's pre-committed fallback: if a NO-sidechain evaluator still
      // breaches its $1.00 ceiling, ESCALATE for an owner-approved $1.75 —
      // do not raise the ceiling autonomously.
      "--disallowedTools",
      "Agent,Task",
      // A ceiling on the second paid session, so it has a worst case at all.
      "--max-turns",
      String(options.maxTurns ?? DEFAULT_EVALUATOR_MAX_TURNS),
    ],
    cwd: options.briefing.checkoutPath,
    env: {
      [BENCHMARK_RUN_ID_ENV_VAR]: options.runId,
      [BENCHMARK_ROLE_ENV_VAR]: "evaluator",
    },
    // NO omitEnv, deliberately, whatever the billing mode: the evaluator is
    // the verifier constant and keeps the api_credits environment. See the
    // field's doc above.
    timeoutMs: options.timeoutMs,
  };
}

/**
 * Mechanism 1, as a check rather than a convention.
 *
 * Throws on any flag that would attach this invocation to an existing
 * conversation. A future caller who adds `--resume` to save tokens gets an
 * exception, not a quietly non-independent evaluation.
 */
export function assertNoSessionReuse(spec: CommandSpec): void {
  const forbidden = ["--resume", "--continue", "-c", "--session-id"];
  const found = spec.args.filter((arg) => forbidden.includes(arg));
  if (found.length > 0) {
    throw new Error(
      `the independent evaluator was invoked with ${found.join(", ")}, which would attach it to an existing conversation. The evaluation must start from nothing; an evaluator that can see the implementation transcript is not independent.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Verdict
// ---------------------------------------------------------------------------

export interface EvaluationAttempt {
  evaluation: IndependentEvaluation | null;
  /** Why there is no evaluation. Null when there is one. */
  unavailableReason: string | null;
  /** The evaluator's session id, when the runtime reported one. */
  sessionId: string | null;
  notes: string[];
}

/** Pull the last fenced json block out of a reply. */
export function extractJsonBlock(text: string): string | null {
  const fences = [...text.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)];
  if (fences.length > 0) return fences[fences.length - 1][1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : null;
}

/**
 * Build a validated evaluation from the evaluator's reply.
 *
 * Every structural field — the two `false` literals, the tool policy, the
 * evaluator's identity — is set HERE, by the harness, from what the harness
 * actually did. None of them is read from the model's output, because a model
 * asserting its own independence is not evidence of it.
 */
export function parseEvaluatorVerdict(options: {
  replyText: string;
  sessionId: string | null;
  evaluatorModelId: string;
  evaluatedAt: string;
  criteriaCount: number;
  criteriaText: string[];
  inputsProvided: IndependentEvaluation["inputsProvided"];
}): EvaluationAttempt {
  const notes: string[] = [];
  const block = extractJsonBlock(options.replyText);
  if (block === null) {
    return {
      evaluation: null,
      unavailableReason:
        "the evaluator's reply contained no JSON verdict. No verdict was inferred from its prose; an evaluation read out of a paragraph is an interpretation, not a score.",
      sessionId: options.sessionId,
      notes,
    };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(block);
  } catch (error) {
    return {
      evaluation: null,
      unavailableReason: `the evaluator's JSON verdict did not parse: ${(error as Error).message}`,
      sessionId: options.sessionId,
      notes,
    };
  }

  if (options.sessionId === null) {
    return {
      evaluation: null,
      unavailableReason:
        "the evaluator runtime reported no session id, so it cannot be shown to have been a separate session from the implementation. Independence that cannot be demonstrated is not recorded as achieved.",
      sessionId: null,
      notes,
    };
  }

  const raw = payload as Record<string, unknown>;
  const rawCriteria = Array.isArray(raw.criteria) ? raw.criteria : [];
  const seen = new Set<number>();
  const criteria = rawCriteria
    .map((entry) => {
      const row = entry as Record<string, unknown>;
      const index = typeof row.index === "number" ? row.index : -1;
      if (index < 0 || index >= options.criteriaCount || seen.has(index)) return null;
      seen.add(index);
      const status = row.status;
      return {
        index,
        criterion: options.criteriaText[index],
        status:
          status === "passed" || status === "failed" || status === "not_evaluated"
            ? status
            : "not_evaluated",
        evidence: redactSecrets(
          typeof row.evidence === "string" && row.evidence.trim().length > 0
            ? row.evidence.trim()
            : "the evaluator returned this criterion without evidence",
        ).slice(0, 2000),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  // Criteria the evaluator did not return are recorded as unscored rather than
  // dropped: a verdict over four of five criteria that reports five is a
  // verdict about a task nobody scored.
  for (let index = 0; index < options.criteriaCount; index += 1) {
    if (seen.has(index)) continue;
    criteria.push({
      index,
      criterion: options.criteriaText[index],
      status: "not_evaluated" as const,
      evidence: "the evaluator returned no result for this criterion",
    });
    notes.push(`criterion ${index} was not scored by the evaluator and is recorded not_evaluated`);
  }
  criteria.sort((a, b) => a.index - b.index);

  const findingsRaw = Array.isArray(raw.findings) ? raw.findings : [];
  const findings = findingsRaw
    .filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    .map((entry) => redactSecrets(entry.trim()).slice(0, 2000));
  if (findings.length === 0) {
    findings.push(
      "The evaluator returned no findings. Recorded as such; the verdict below rests on the criterion evidence alone.",
    );
  }

  const scoreFraction =
    typeof raw.completedScopeFraction === "number" &&
    raw.completedScopeFraction >= 0 &&
    raw.completedScopeFraction <= 1
      ? raw.completedScopeFraction
      : null;
  if (scoreFraction === null) {
    notes.push(
      "the evaluator gave no usable completed-scope fraction; it was derived from the criteria it scored",
    );
  }
  const scored = criteria.filter((c) => c.status !== "not_evaluated");
  const derivedFraction =
    scored.length === 0 ? 0 : scored.filter((c) => c.status === "passed").length / scored.length;

  const anyFailed = criteria.some((c) => c.status === "failed");
  const claimedCompleted = raw.taskCompleted === true;
  if (claimedCompleted && anyFailed) {
    notes.push(
      "the evaluator claimed the task was completed while marking at least one criterion failed; the criteria were taken as authoritative and the verdict recorded as not completed",
    );
  }

  try {
    const evaluation = IndependentEvaluationSchema.parse({
      evaluatorId: EVALUATOR_ID,
      evaluatorSessionId: options.sessionId,
      evaluatorModelId: options.evaluatorModelId,
      evaluatedAt: options.evaluatedAt,
      reusedImplementationSession: false,
      sawImplementerSelfAssessment: false,
      toolPolicy: "read_only_plus_tests",
      taskCompleted: claimedCompleted && !anyFailed,
      criteria,
      completedScopeFraction: round4(scoreFraction ?? derivedFraction),
      unrelatedFileChanges: (Array.isArray(raw.unrelatedFileChanges)
        ? raw.unrelatedFileChanges
        : []
      )
        .filter((entry): entry is string => typeof entry === "string" && entry.length > 0)
        .slice(0, 200),
      findings,
      inputsProvided: options.inputsProvided,
    });
    return { evaluation, unavailableReason: null, sessionId: options.sessionId, notes };
  } catch (error) {
    return {
      evaluation: null,
      unavailableReason: `the evaluator's verdict did not satisfy the evaluation contract: ${(error as Error).message}`,
      sessionId: options.sessionId,
      notes,
    };
  }
}

/**
 * Run the evaluator.
 *
 * In a dry run nothing is invoked and the attempt says so — the evaluation is
 * a paid session like the implementation, and the whole point of the dry-run
 * mode is that neither happens.
 */
export async function runIndependentEvaluation(
  host: RunnerHost,
  options: EvaluatorInvocationOptions & {
    mode: "dry_run" | "live";
    evaluatedAt: string;
    criteriaText: string[];
    /**
     * When set, the evaluator's raw stdout (the stream-json) and stderr are
     * written here — redacted — REGARDLESS of the exit code. Observability
     * only: the r2-valid incident (2026-08-14) lost the evaluator's terminal
     * event because a nonzero exit kept only a 600-char stderr slice, and the
     * stderr held nothing but benign CLI warnings. Persistence failures are
     * reported in `notes` and never fail the evaluation.
     */
    transcriptDir?: string;
  },
): Promise<
  EvaluationAttempt & {
    spec: CommandSpec;
    capture: ControlledSessionCapture | null;
    /** The auth source the evaluator's own init event reported. Proof, per session. */
    apiKeySource: string | null;
    /** Rate/usage-limit signals from the evaluator's stream. */
    throttleEvents: string[];
  }
> {
  const spec = buildEvaluatorInvocation(options);
  assertNoSessionReuse(spec);

  if (options.mode !== "live") {
    return {
      spec,
      capture: null,
      apiKeySource: null,
      throttleEvents: [],
      evaluation: null,
      unavailableReason:
        "dry run: the independent evaluator was not invoked, because an evaluator session is a paid model call like the implementation it evaluates.",
      sessionId: null,
      notes: [],
    };
  }

  const result = await host.run(spec);
  const parsed = parseStreamJson(result.stdout, {
    exitCode: result.exitCode,
    timedOut: result.timedOut,
  });

  const persistenceNotes: string[] = [];
  if (options.transcriptDir !== undefined) {
    try {
      host.makeDirectory(options.transcriptDir);
      const stdoutPath = join(options.transcriptDir, `${options.runId}-evaluator-stdout.jsonl`);
      const stderrPath = join(options.transcriptDir, `${options.runId}-evaluator-stderr.log`);
      host.writeTextFile(stdoutPath, redactSecrets(result.stdout));
      host.writeTextFile(stderrPath, redactSecrets(result.stderr));
      persistenceNotes.push(
        `evaluator streams persisted (exit ${result.exitCode}): stdout ${stdoutPath}, stderr ${stderrPath}`,
      );
    } catch (error) {
      persistenceNotes.push(
        `evaluator stream persistence FAILED (observability only; the evaluation itself is unaffected): ${(error as Error).message}`,
      );
    }
  }

  // The evaluator's own consumption, whatever its verdict turns out to be. A
  // session that produced no usable verdict still spent money, and a ledger
  // that only counted successful evaluations would understate every batch.
  const capture: ControlledSessionCapture = {
    role: "evaluator",
    sessionId: parsed.sessionId,
    responses: parsed.responses,
    responsesWithoutUsage: parsed.responsesWithoutUsage,
    rollupTotalTokens: parsed.rollupTotalTokens,
    rollupUsage: parsed.rollupUsage,
    modelUsageRollup: parsed.modelUsageRollup,
    reportedCostUsd: parsed.reportedCostUsd,
    declaredModelId: options.modelId,
  };

  // Under stream-json the reply is the final `result` event's `result` field.
  // The single-object `--output-format json` shape is still accepted, so a
  // runtime that changes back degrades to "could not parse" rather than to a
  // wrong verdict; raw stdout is the last resort.
  let replyText = parsed.resultText ?? result.stdout;
  if (parsed.resultText === null) {
    try {
      const payload = JSON.parse(result.stdout) as Record<string, unknown>;
      if (typeof payload.result === "string") replyText = payload.result;
    } catch {
      /* keep stdout */
    }
  }

  if (result.exitCode !== 0) {
    return {
      spec,
      capture,
      apiKeySource: parsed.apiKeySource,
      throttleEvents: parsed.throttleEvents,
      evaluation: null,
      // The terminal exit status parsed from the stream names WHY the runtime
      // stopped (e.g. `limit_reached` for error_max_turns) — the stderr slice
      // alone carried only benign warnings in the r2-valid incident.
      unavailableReason:
        `the evaluator session exited ${result.exitCode} ` +
        `(stream terminal status: ${parsed.exitStatus}): ` +
        redactSecrets(result.stderr).slice(0, 600),
      sessionId: parsed.sessionId,
      notes: [...parsed.warnings, ...persistenceNotes],
    };
  }

  const attempt = parseEvaluatorVerdict({
    replyText,
    sessionId: parsed.sessionId,
    evaluatorModelId: options.modelId,
    evaluatedAt: options.evaluatedAt,
    criteriaCount: options.criteriaText.length,
    criteriaText: options.criteriaText,
    inputsProvided: [
      "task_statement",
      "acceptance_criteria",
      "starting_commit",
      "final_diff",
      "repository_checkout",
    ],
  });
  return {
    ...attempt,
    spec,
    capture,
    apiKeySource: parsed.apiKeySource,
    throttleEvents: parsed.throttleEvents,
    notes: [...attempt.notes, ...parsed.warnings, ...persistenceNotes],
  };
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
