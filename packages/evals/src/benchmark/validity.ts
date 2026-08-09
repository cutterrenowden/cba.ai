/**
 * THE DETERMINISTIC VALIDITY GATE — may this run calibrate anything?
 *
 * ===========================================================================
 * WHY A GATE, WHEN THE SCHEMA ALREADY REFUSES SO MUCH
 * ===========================================================================
 *
 * The contract answers "is this record well-formed and internally consistent".
 * `isBenchmarkEvidence` answers "was something measured at all". Neither
 * answers the question a calibration experiment actually has: WAS THE
 * EXECUTION THE EXPERIMENT THE RECORD DESCRIBES? A run whose executor was
 * blocked by the permission system produces a beautifully consistent record of
 * an experiment nobody ran — the first paid execution of this harness was
 * exactly that, and prose in an agent's final message was the only evidence.
 *
 * This module turns that judgement into a checklist a machine applies the same
 * way every time. No LLM is involved; every check reads a field the harness
 * recorded, and every failure carries a CLASS so the diagnosis starts from a
 * name rather than from a log dive.
 *
 * ===========================================================================
 * VALIDITY IS ABOUT THE MEASUREMENT, NOT THE TASK OUTCOME
 * ===========================================================================
 *
 * An agent that genuinely attempted the task and FAILED it is valid
 * calibration evidence — real executions fail, and a forecast model that never
 * sees failure is calibrated to fiction. What is NOT evidence is a run where
 * the harness prevented normal execution: tools the frozen config meant to
 * grant were refused, the pipeline lost the measurement, the ledger cannot
 * account for the calls. The checks below distinguish exactly these.
 *
 * Fail closed: every check that cannot PROVE its condition holds, fails.
 */
import {
  directUsageIsMeasurable,
  envelopeBlockers,
  isBenchmarkEvidence,
  type BenchmarkExecutionRecord,
} from "@cba/contracts";

/** Failure classes, so a diagnosis starts from a name. */
export type ValidityFailureClass =
  | "no_measured_outcome"
  | "not_measured_evidence"
  | "superseded_record"
  | "no_execution_envelope"
  | "not_a_live_run"
  | "no_session_telemetry"
  | "executor_terminal_state"
  | "wrong_model_served"
  | "executor_blocked_by_permissions"
  | "change_surface_exceeded"
  | "acceptance_never_ran"
  | "evaluator_missing"
  | "ledger_missing"
  | "ledger_not_measurable"
  | "duplicate_response_accounting"
  | "unaccounted_subagent_usage"
  | "reconciliation_missing"
  | "reconciliation_not_direct"
  | "implementation_cost_missing"
  | "evaluator_cost_missing"
  | "duration_missing"
  | "envelope_blocked"
  | "pipeline_failure_recorded";

export interface ValidityFailure {
  class: ValidityFailureClass;
  detail: string;
}

export interface CalibrationValidity {
  valid: boolean;
  failures: ValidityFailure[];
  /** Every check that ran, pass or fail, so "it passed" is auditable. */
  checked: string[];
}

/**
 * Case-insensitive membership, deliberately: the defect this guards against
 * was `read` frozen where the CLI wanted `Read`, and a gate that treated those
 * as different tools would MISS the exact failure it exists to catch.
 */
function frozenToolSet(record: BenchmarkExecutionRecord): Set<string> {
  return new Set(
    record.preExecution.agentConfig.toolsEnabled.map((tool) => tool.toLowerCase()),
  );
}

export function assessCalibrationValidity(record: BenchmarkExecutionRecord): CalibrationValidity {
  const failures: ValidityFailure[] = [];
  const checked: string[] = [];
  const fail = (cls: ValidityFailureClass, detail: string) => failures.push({ class: cls, detail });
  const check = (name: string) => checked.push(name);

  const envelope = record.execution;
  const session = envelope?.session;
  const ledger = envelope?.directUsage;

  // ---- the record is a measurement at all ---------------------------------
  check("outcome is measured");
  if (record.outcome.status !== "measured") {
    fail(
      "no_measured_outcome",
      `outcome.status is "${record.outcome.status}"; a run that produced no measured outcome has nothing to calibrate with`,
    );
  }

  check("record is measured evidence (class + outcome)");
  if (!isBenchmarkEvidence(record)) {
    fail("not_measured_evidence", "isBenchmarkEvidence is false for this record");
  }

  check("record is not superseded");
  if (record.supersededBy !== undefined) {
    fail("superseded_record", `superseded by "${record.supersededBy}"; invalid for execution and for evidence`);
  }

  // ---- the execution really happened, as described ------------------------
  check("execution envelope exists");
  if (envelope === undefined) {
    fail("no_execution_envelope", "the record carries no execution envelope, so how it was obtained cannot be audited");
  }

  check("mode is live");
  if (envelope !== undefined && envelope.mode !== "live") {
    fail("not_a_live_run", `execution.mode is "${envelope.mode}"`);
  }

  check("session telemetry exists");
  if (envelope !== undefined && session === undefined) {
    fail("no_session_telemetry", "no agent session telemetry; the intended agent cannot be shown to have started");
  }

  check("executor reached a completed terminal state");
  if (session !== undefined && session.exitStatus !== "completed") {
    fail(
      "executor_terminal_state",
      `the session ended "${session.exitStatus}"; a truncated or errored execution is not the cost of the task`,
    );
  }

  // ---- the INTENDED model actually served ---------------------------------
  //
  // The runtime reports the served model on every response and the ledger's
  // per-model rows carry it. A user-level settings file can set a different
  // default model, and a benchmark that silently ran on it would measure the
  // wrong thing perfectly. A dated snapshot of the frozen model
  // (`<frozen>-YYYYMMDD`) counts as the same model, stated more precisely.
  check("every counted response was served by the frozen model");
  if (ledger !== undefined) {
    const frozen = record.preExecution.agentConfig.modelId;
    const served = [...new Set(ledger.requests.filter((row) => row.role === "implementer").map((row) => row.modelId))];
    const foreign = served.filter((model) => model !== frozen && !model.startsWith(`${frozen}-`));
    if (served.length === 0) {
      fail("wrong_model_served", "no implementer response names a model, so the intended model cannot be shown to have served");
    } else if (foreign.length > 0) {
      fail(
        "wrong_model_served",
        `the frozen config declares "${frozen}" but response(s) were served by ${foreign.join(", ")}`,
      );
    }
  }

  // ---- the executor was actually ABLE to work -----------------------------
  //
  // The heart of the gate, and the check the first paid execution needed.
  // A denial of a tool the frozen configuration INTENDED to grant means the
  // harness blocked the executor; a denial of a tool never granted is the
  // agent asking for something it was not given, which is ordinary behaviour.
  check("no frozen-config tool was refused by the permission system");
  if (session !== undefined) {
    if (session.toolDenialCount === undefined) {
      fail(
        "executor_blocked_by_permissions",
        "the session carries no tool-denial accounting, so the executor cannot be SHOWN to have been unblocked; fail closed",
      );
    } else if (session.toolDenialCount > 0) {
      const frozen = frozenToolSet(record);
      const blockedFrozen = Object.entries(session.toolDenialsByName ?? {}).filter(([name]) =>
        frozen.has(name.toLowerCase()),
      );
      if (blockedFrozen.length > 0) {
        fail(
          "executor_blocked_by_permissions",
          `the permission system refused tool(s) the frozen config grants: ${blockedFrozen
            .map(([name, count]) => `${name} x${count}`)
            .join(", ")}. The executor was blocked by the harness, not measured.`,
        );
      }
      // Denials of never-granted tools are recorded by the session notes and
      // do not invalidate: an agent asking for a tool it was not given is
      // real agent behaviour, not a harness defect.
    }
  }

  // ---- the change surface is trustworthy ----------------------------------
  check("change surface within limits and not truncated");
  if (envelope?.acceptance?.changeSurfaceExceeded === true) {
    fail(
      "change_surface_exceeded",
      `the run changed ${envelope.acceptance.totalChangedFileCount ?? "more than 500"} file(s); the surface was truncated and cannot be trusted as the task's change`,
    );
  }

  // ---- both verdicts exist -------------------------------------------------
  check("deterministic acceptance ran");
  if (envelope !== undefined && (envelope.acceptance === undefined || envelope.acceptance.commands.length === 0)) {
    fail("acceptance_never_ran", "no acceptance command result is recorded; the deterministic half of the verdict is missing");
  }

  check("independent evaluator ran");
  if (envelope !== undefined && envelope.evaluation === undefined) {
    fail("evaluator_missing", "no independent evaluation is on the envelope");
  }

  // ---- the accounting is whole --------------------------------------------
  check("per-response ledger exists and is measurable");
  if (envelope !== undefined && ledger === undefined) {
    fail("ledger_missing", "no per-response usage ledger was built");
  } else if (ledger !== undefined && !directUsageIsMeasurable(ledger)) {
    fail(
      "ledger_not_measurable",
      `the ledger is ${ledger.completeness}/${ledger.contamination}: ${ledger.refusals[0] ?? "no reason recorded"}`,
    );
  }

  // A SUBAGENT is a set of model calls the top-level stream does not carry.
  // If the runtime's roll-up includes them, the input/cache identity breaks
  // and the ledger refuses (fail closed); if it EXCLUDES them, the identity
  // holds while real spend goes uncounted — a silent undercount with nothing
  // downstream to catch it. Either way a session that spawned subagents is not
  // the single-session accounting this ledger describes, so it is refused by
  // NAME here rather than by whichever arithmetic happens to notice.
  check("the session spawned no subagents the ledger cannot account for");
  if (session !== undefined) {
    const subagentTools = ["Task", "Agent"];
    const used = subagentTools.filter((tool) => (session.toolCallsByName ?? {})[tool] !== undefined);
    if (used.length > 0) {
      fail(
        "unaccounted_subagent_usage",
        `the session called ${used.join(" and ")} (${used
          .map((tool) => `${tool} x${(session.toolCallsByName ?? {})[tool]}`)
          .join(", ")}); subagent model calls do not appear in the top-level stream, so their usage cannot be shown to be counted`,
      );
    }
  }

  // Defense in depth behind the contract's own backstop: one API response,
  // one row. The third paid run's total was inflated two-thirds by the stream
  // repeating each message's usage once per content block.
  check("no API response is counted more than once");
  if (ledger !== undefined) {
    const seen = new Set<string>();
    for (const row of ledger.requests) {
      if (row.messageId === undefined) continue;
      const key = `${row.sessionId}:${row.messageId}`;
      if (seen.has(key)) {
        fail(
          "duplicate_response_accounting",
          `message ${row.messageId} appears more than once in session ${row.sessionId}; the totals double-count it`,
        );
        break;
      }
      seen.add(key);
    }
  }

  check("reconciliation exists and chose the direct measurement");
  if (envelope !== undefined && envelope.reconciliation === undefined) {
    fail("reconciliation_missing", "no usage reconciliation is on the envelope");
  } else if (
    envelope?.reconciliation !== undefined &&
    envelope.reconciliation.chosenSource !== "direct_api_response"
  ) {
    fail(
      "reconciliation_not_direct",
      `reconciliation chose "${envelope.reconciliation.chosenSource ?? "nothing"}"; a calibration observation must rest on the per-response count`,
    );
  }

  check("implementation cost captured");
  if (session !== undefined && session.reportedCostUsd === undefined) {
    fail("implementation_cost_missing", "the implementation session carries no cost figure");
  }

  check("evaluator cost captured");
  if (ledger !== undefined) {
    const evaluator = ledger.sessions.find((entry) => entry.role === "evaluator");
    if (evaluator === undefined || evaluator.reportedCostUsd === null) {
      fail("evaluator_cost_missing", "the evaluator session's cost is not in the ledger");
    }
  }

  check("elapsed duration captured and positive");
  if (session !== undefined && !(session.elapsedHours > 0)) {
    fail("duration_missing", `elapsedHours is ${session.elapsedHours}`);
  }

  // ---- nothing else blocks -------------------------------------------------
  check("envelope has no blockers");
  if (envelope !== undefined) {
    const blockers = envelopeBlockers(envelope);
    if (blockers.length > 0) {
      fail("envelope_blocked", blockers.join("; ").slice(0, 800));
    }
  }

  check("no pipeline failure is recorded");
  const failureNote = (envelope?.missingCapabilities ?? []).find((entry) =>
    entry.startsWith("pipeline_failure:"),
  );
  if (failureNote !== undefined) {
    fail("pipeline_failure_recorded", failureNote.slice(0, 400));
  }

  return { valid: failures.length === 0, failures, checked };
}

/**
 * One line for a report: the verdict and the first failure.
 *
 * The full failure list is on the structure; this exists so a round record can
 * carry the verdict without quoting a page.
 */
export function describeValidity(validity: CalibrationValidity): string {
  if (validity.valid) {
    return `VALID calibration evidence: all ${validity.checked.length} deterministic checks passed.`;
  }
  return `INVALID (${validity.failures.length} failure(s), ${validity.checked.length} checks): ${validity.failures
    .map((failure) => failure.class)
    .join(", ")} — first: ${validity.failures[0].detail}`;
}
