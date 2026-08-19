/**
 * THE PAID-EXECUTION GATE.
 *
 * ===========================================================================
 * WHAT THIS FILE IS
 * ===========================================================================
 *
 * Everything else in `auto/` is machinery for running an agent and measuring
 * what it cost. This file is the thing standing in front of it. Nothing in the
 * automated runner may make a billable call without passing through
 * `authorizePaidExecution`, and the pipeline calls it exactly once, before any
 * process is spawned and before any provider endpoint is contacted.
 *
 * ===========================================================================
 * DRY RUN IS THE DEFAULT, AND IT IS NOT A SIMULATION MODE
 * ===========================================================================
 *
 * `dry_run` is what happens when the caller says nothing. It walks the entire
 * flow — verifies the frozen record, resolves the checkout, builds the exact
 * agent command line, resolves the attribution window, assembles the record —
 * and executes NOTHING that costs money. It is how this harness is developed
 * and tested, and a record produced under it can never be evidence: the
 * contract refuses a measured outcome on a dry-run envelope
 * (`benchmark.ts`, the `execution.mode === "dry_run"` cross-check).
 *
 * ===========================================================================
 * THE FOUR CONDITIONS
 * ===========================================================================
 *
 * A live paid run requires ALL FOUR, and none of them is inferable from
 * another:
 *
 *   1. RUN_PAID_BENCHMARKS=true in the environment.
 *   2. An explicit per-run ceiling in USD.
 *   3. An explicit batch ceiling in USD.
 *   4. A confirmation supplied AFTER the cost estimate exists.
 *
 * Condition 4 is why `authorizePaidExecution` takes the estimate and the
 * confirmation together rather than checking a flag set earlier: a
 * confirmation given before anybody knew the number is not a confirmation of
 * that number. The recommended ceilings are exported below, but they are NOT
 * applied as silent defaults — a missing ceiling is a refusal whose message
 * names the recommended value, because a limit the operator never typed is a
 * limit nobody chose.
 *
 * ===========================================================================
 * THREE CEILINGS, NOT ONE, BECAUSE A RUN IS TWO PAID SESSIONS
 * ===========================================================================
 *
 * Every run starts an IMPLEMENTATION session and, after it, an independent
 * EVALUATOR session. A single combined ceiling cannot tell them apart, so a
 * runaway implementation would consume the evaluator's budget and the batch's
 * at once, and the operator would learn about it from an invoice.
 *
 *   implementationUsd  one implementation session       (recommended $10)
 *   evaluatorUsd       one evaluator session            (recommended $6)
 *   combinedUsd        every session of every run       (recommended $20)
 *   maxLiveRuns        how many runs may execute at all (recommended 1)
 *
 * ===========================================================================
 * WHAT "ENFORCEABLE" HONESTLY MEANS HERE
 * ===========================================================================
 *
 * This runner cannot stop a session mid-flight: it spawns a CLI, the CLI bills
 * as it goes, and there is no cost flag it accepts. Claiming a hard mid-session
 * cap would be a lie that reads as a safety feature. What IS enforceable, and
 * what `BenchmarkBudget` implements, is three real mechanisms:
 *
 *   PREVENTIVE   a session is not started unless its own ceiling and the
 *                remaining combined budget both cover its worst case. The
 *                implementation is checked against the frozen forecast's
 *                pessimistic cost; the evaluator is checked against the
 *                combined budget left after the implementation's ACTUAL cost
 *                is known, which is a stronger check than an estimate.
 *   BOUNDING     each session carries a turn ceiling, so its worst case is
 *                finite rather than a matter of hope.
 *   TERMINAL     after each session the ACTUAL cost is checked against that
 *                session's ceiling. A breach refuses the record, stops the
 *                next paid session, and aborts the batch. It cannot un-spend
 *                the overrun; it can and does stop the next one.
 *
 * `maxLiveRuns` is purely preventive and is the strongest of the four: it is
 * checked before anything is spawned, so a batch that should have been one run
 * cannot become six because a loop was written wrong.
 *
 * ===========================================================================
 * TWO THINGS THIS FILE REFUSES TO DO QUIETLY
 * ===========================================================================
 *
 * ===========================================================================
 * THE ESTIMATE IS THE PESSIMISTIC BOUND, NOT THE EXPECTED VALUE
 * ===========================================================================
 *
 * The check runs BEFORE execution, so the only useful question is "what is the
 * worst this can bill", not "what do we think it will bill". The estimate
 * passed in is the frozen forecast's PESSIMISTIC cost. Using the expected
 * value would authorise a run whose own forecast says it might cost three
 * times the ceiling.
 *
 * ===========================================================================
 * TWO THINGS THIS FILE REFUSES TO DO QUIETLY
 * ===========================================================================
 *
 * BILLING MODE. Claude Code bills a subscription when no API key is present
 * and API credits when one is. Those are different budgets belonging to
 * different people. The caller must DECLARE which one it intends, and a
 * declaration that contradicts the environment is a refusal — so a run can
 * never silently move from Max usage onto API credits because a key happened
 * to be exported in the shell.
 *
 * CONSOLE SETTINGS. Nothing in this package reads, writes, enables or modifies
 * any provider console setting, auto-reload or top-up configuration. There is
 * no code path to; the absence is asserted by the suite.
 */

/** Recommended ceilings. Named, exported, and never applied silently. */
export const DEFAULT_MAX_IMPLEMENTATION_COST_USD = 10;
export const DEFAULT_MAX_EVALUATOR_COST_USD = 6;
export const DEFAULT_MAX_COMBINED_COST_USD = 20;
export const DEFAULT_MAX_LIVE_RUNS = 1;

/**
 * Kept as an alias of the implementation ceiling.
 *
 * `--max-cost-usd` has always meant "the ceiling on the run's own work", and
 * that is now the implementation ceiling by name. The old spelling stays
 * exported so an operator's muscle memory and any existing wrapper keep
 * meaning the same thing rather than silently meaning the combined figure.
 */
export const DEFAULT_MAX_COST_PER_RUN_USD = DEFAULT_MAX_IMPLEMENTATION_COST_USD;

/** The environment variable that must be exactly "true" for a live run. */
export const PAID_BENCHMARK_ENV_VAR = "RUN_PAID_BENCHMARKS";

export type BenchmarkRunMode = "dry_run" | "live";

/**
 * Which budget a live run spends.
 *
 * Declared by the caller, checked against the environment. There is no
 * "whichever is available" value, deliberately.
 *
 * `claude_subscription` (2026-08-17, owner-approved regime; per-role since
 * the sub-c1 abort): the harness strips the token family from the
 * IMPLEMENTER's child environment only, so the model-under-test bills the
 * machine's claude.ai login (~zero marginal invoice) while the EVALUATOR —
 * the verifier constant — keeps the api_credits environment and is invoiced
 * and settled normally. Requires an API key to be present (the evaluator
 * needs it). The record carries the per-role proof (`billingRoute`). It is
 * NOT the legacy `subscription` mode, which merely asserts no key is present
 * and refuses when one is.
 */
export type BillingMode = "subscription" | "api_credits" | "claude_subscription";

export interface CostLimits {
  /** Ceiling for ONE implementation session, in USD. */
  implementationUsd: number;
  /**
   * Ceiling for ONE evaluator session, in USD. Separate from the above because
   * a combined figure cannot stop one of the two from consuming the other's
   * budget, and the evaluator is the session with no frozen forecast.
   */
  evaluatorUsd: number;
  /** Ceiling for every session of every run in this batch, in USD. */
  combinedUsd: number;
  /**
   * How many runs may execute live at all. Checked before anything is spawned,
   * so a loop that should have run once cannot run six times.
   */
  maxLiveRuns: number;
  /**
   * OPTIONAL forecast-ADMISSION ceiling, in USD (--forecast-admission-usd).
   *
   * The model-under-test's frozen forecast is an OBSERVATION, and its
   * pessimistic cost can be high precisely when the forecast is the thing
   * being measured (semver r1: pessimistic $8.17, expected settle ~$1.2).
   * Without this field, admitting such a run requires raising the REAL spend
   * ceilings to fit a number nobody intends to spend.
   *
   * When present, the pessimistic-forecast admissibility test runs against
   * THIS value alone. It AUTHORIZES NO SPEND, structurally: it is booked in no
   * reservation, it settles nothing, and it appears in no budget arithmetic.
   * Every real bound is unchanged — the implementation session stays
   * hard-capped at `implementationUsd` (terminal enforcement, and it gates the
   * evaluator), the evaluator at `evaluatorUsd`, and the combined/batch
   * booking becomes the REAL worst case, `implementationUsd + evaluatorUsd` —
   * the same figure the experiment ledger has always reserved.
   *
   * Absent means the old behavior exactly: the pessimistic forecast must fit
   * the implementation ceiling itself.
   */
  forecastAdmissionUsd?: number;
}

export interface PaidExecutionRequest {
  mode: BenchmarkRunMode;
  runId: string;
  /**
   * Worst-case cost of the IMPLEMENTATION session, in USD — the frozen
   * forecast's PESSIMISTIC value. See the module header for why it is not the
   * expected one.
   */
  estimatedCostUsdPessimistic: number;
  /** USD already authorised or spent earlier in this batch, both sessions. */
  batchSpentUsd: number;
  /** How many runs have already executed live in this batch. */
  liveRunsAlreadyStarted?: number;
  limits: Partial<CostLimits>;
  /** Raw value of RUN_PAID_BENCHMARKS, as read from the environment. */
  paidBenchmarksEnvValue: string | undefined;
  /**
   * What the operator typed to confirm, obtained AFTER the estimate above was
   * computed. Must equal the run id exactly — a bare "yes" confirms nothing in
   * particular, and a stale confirmation from an earlier run would pass one.
   */
  confirmation: string | undefined;
  /** Which budget the caller INTENDS to spend. */
  declaredBillingMode: BillingMode | undefined;
  /** Whether an API key is present in the environment. The VALUE is never read. */
  apiKeyPresent: boolean;
}

export interface PaidExecutionDecision {
  authorized: boolean;
  mode: BenchmarkRunMode;
  /** Every reason the request was refused. Empty when authorised. */
  refusals: string[];
  /** Resolved ceilings, present only when the request was authorised. */
  limits: CostLimits | null;
  billingMode: BillingMode | null;
  /** Batch spend if this run bills its pessimistic estimate. */
  projectedBatchSpendUsd: number;
  /** One sentence for a log line. Never contains a credential. */
  summary: string;
}

/**
 * The gate. Pure: it reads no environment, spawns no process, and opens no
 * socket — every input arrives as an argument, so the decision is testable
 * without a shell and cannot depend on ambient state a test forgot to clear.
 */
export function authorizePaidExecution(request: PaidExecutionRequest): PaidExecutionDecision {
  const refusals: string[] = [];

  if (request.mode === "dry_run") {
    // The admission ceiling is echoed in the dry-run plan with the same words
    // the live summary uses, so what the operator reads before adding the
    // live flag is what the guard will actually apply.
    const dryAdmission = request.limits.forecastAdmissionUsd;
    return {
      authorized: true,
      mode: "dry_run",
      refusals: [],
      limits: null,
      billingMode: null,
      projectedBatchSpendUsd: request.batchSpentUsd,
      summary:
        "DRY RUN: no agent will execute, no provider will be called, and no record produced by this run can be evidence." +
        (typeof dryAdmission === "number" && Number.isFinite(dryAdmission) && dryAdmission > 0
          ? ` Forecast-admission ceiling $${dryAdmission.toFixed(2)} (admissibility only; it authorizes no spend).`
          : ""),
    };
  }

  // ---- condition 1: the environment flag ---------------------------------
  if (request.paidBenchmarksEnvValue !== "true") {
    refusals.push(
      `${PAID_BENCHMARK_ENV_VAR} is ${request.paidBenchmarksEnvValue === undefined ? "not set" : `"${request.paidBenchmarksEnvValue}"`}; a live paid benchmark requires ${PAID_BENCHMARK_ENV_VAR}=true`,
    );
  }

  // ---- conditions 2 and 3: explicit ceilings, one per paid session -------
  const positive = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value) && value > 0;

  const implementationUsd = request.limits.implementationUsd;
  const evaluatorUsd = request.limits.evaluatorUsd;
  const combinedUsd = request.limits.combinedUsd;
  const maxLiveRuns = request.limits.maxLiveRuns;

  if (!positive(implementationUsd)) {
    refusals.push(
      `no implementation ceiling was supplied; pass --max-implementation-cost-usd explicitly (the recommended value is ${DEFAULT_MAX_IMPLEMENTATION_COST_USD}). It is not defaulted, because a limit nobody typed is a limit nobody chose.`,
    );
  }
  if (!positive(evaluatorUsd)) {
    refusals.push(
      `no evaluator ceiling was supplied; pass --max-evaluator-cost-usd explicitly (the recommended value is ${DEFAULT_MAX_EVALUATOR_COST_USD}). The evaluator is a second paid session with no frozen forecast of its own, so a combined ceiling alone cannot bound it.`,
    );
  }
  if (!positive(combinedUsd)) {
    refusals.push(
      `no combined ceiling was supplied; pass --max-combined-cost-usd explicitly (the recommended value is ${DEFAULT_MAX_COMBINED_COST_USD}).`,
    );
  }
  if (typeof maxLiveRuns !== "number" || !Number.isInteger(maxLiveRuns) || maxLiveRuns < 1) {
    refusals.push(
      `no live-run count limit was supplied; pass --max-live-runs explicitly (the recommended value is ${DEFAULT_MAX_LIVE_RUNS}). It is the only ceiling that is fully preventive, and it is what stops a mis-written batch.`,
    );
  }

  // A combined ceiling that cannot fit one full run is a configuration nobody
  // can satisfy, and finding that out after the implementation has been paid
  // for is the expensive way to find it out.
  if (positive(implementationUsd) && positive(evaluatorUsd) && positive(combinedUsd)) {
    if (implementationUsd + evaluatorUsd > combinedUsd) {
      refusals.push(
        `the per-session ceilings ($${implementationUsd.toFixed(2)} implementation + $${evaluatorUsd.toFixed(2)} evaluator = $${(implementationUsd + evaluatorUsd).toFixed(2)}) exceed the combined ceiling $${combinedUsd.toFixed(2)}; one run could not complete both sessions within the batch budget`,
      );
    }
  }

  // ---- the live-run count, checked before anything is spawned ------------
  const alreadyStarted = request.liveRunsAlreadyStarted ?? 0;
  if (typeof maxLiveRuns === "number" && alreadyStarted >= maxLiveRuns) {
    refusals.push(
      `this batch has already executed ${alreadyStarted} live run(s) and the limit is ${maxLiveRuns}; nothing further will be started`,
    );
  }

  // ---- condition 4: confirmation of THIS run, after the estimate ---------
  if (request.confirmation === undefined || request.confirmation.length === 0) {
    refusals.push(
      `no confirmation was given; a live run must be confirmed immediately before execution by supplying the run id "${request.runId}" verbatim`,
    );
  } else if (request.confirmation !== request.runId) {
    refusals.push(
      `confirmation "${request.confirmation}" does not match run id "${request.runId}"; a confirmation that does not name the run it authorises could have been typed for a different one`,
    );
  }

  // ---- the estimate against the ceilings ---------------------------------
  //
  // TWO MODES, chosen by whether a forecast-admission ceiling was supplied.
  //
  // WITHOUT one (the default, and the exact historical behavior): the
  // pessimistic forecast must fit the implementation ceiling itself, and the
  // combined projection books the forecast plus the evaluator's reservation.
  //
  // WITH one: the forecast is an OBSERVATION of the model under test, not a
  // spend intention, so it is tested against the admission ceiling ALONE.
  // The real bounds do not move: the implementation session remains
  // hard-capped at its own ceiling (terminal enforcement, and a breach stops
  // its evaluator and the batch), and the combined projection books the REAL
  // worst case — implementation ceiling plus evaluator ceiling, the same
  // figure the experiment ledger reserves. The admission value itself is
  // booked nowhere, settles nothing, and appears in no spend arithmetic.
  const admissionRaw = request.limits.forecastAdmissionUsd;
  if (admissionRaw !== undefined && !positive(admissionRaw)) {
    refusals.push(
      `a forecast-admission ceiling was supplied as ${String(admissionRaw)}, which is not a positive number; a mis-typed --forecast-admission-usd must be corrected, not silently ignored`,
    );
  }
  const admissionUsd = admissionRaw !== undefined && positive(admissionRaw) ? admissionRaw : undefined;

  const estimate = request.estimatedCostUsdPessimistic;
  if (!Number.isFinite(estimate) || estimate < 0) {
    refusals.push(
      "no usable pessimistic cost estimate was supplied; a run whose worst case is unknown cannot be checked against a ceiling",
    );
  } else if (admissionUsd !== undefined) {
    if (estimate > admissionUsd) {
      refusals.push(
        `the frozen forecast's worst-case implementation cost $${estimate.toFixed(2)} exceeds the forecast-admission ceiling $${admissionUsd.toFixed(2)}; the run is inadmissible. The admission ceiling authorizes no spend — real spend stays bounded by the session ceilings — so raise --forecast-admission-usd only if a forecast this high should still be attempted.`,
      );
    }
    if (positive(implementationUsd) && positive(evaluatorUsd) && positive(combinedUsd)) {
      const booked = implementationUsd + evaluatorUsd;
      const projected = request.batchSpentUsd + booked;
      if (projected > combinedUsd) {
        refusals.push(
          `this run would bring batch worst-case booking to $${projected.toFixed(2)} — $${request.batchSpentUsd.toFixed(2)} already committed plus the $${implementationUsd.toFixed(2)} implementation and $${evaluatorUsd.toFixed(2)} evaluator ceilings — over the combined ceiling $${combinedUsd.toFixed(2)}`,
        );
      }
    }
  } else {
    if (positive(implementationUsd) && estimate > implementationUsd) {
      refusals.push(
        `the frozen forecast's worst-case implementation cost $${estimate.toFixed(2)} exceeds the implementation ceiling $${implementationUsd.toFixed(2)}`,
      );
    }
    // The evaluator's ceiling is RESERVED here rather than checked later. The
    // evaluator has no forecast, so the only moment its budget can be
    // guaranteed is before the implementation has spent any of it.
    const reserved = positive(evaluatorUsd) ? evaluatorUsd : 0;
    const projected = request.batchSpentUsd + estimate + reserved;
    if (positive(combinedUsd) && projected > combinedUsd) {
      refusals.push(
        `this run would bring batch spend to $${projected.toFixed(2)} — $${request.batchSpentUsd.toFixed(2)} already committed, $${estimate.toFixed(2)} worst-case implementation, $${reserved.toFixed(2)} reserved for its evaluator — over the combined ceiling $${combinedUsd.toFixed(2)}`,
      );
    }
  }

  // ---- billing mode: declared, and consistent with the environment -------
  const declared = request.declaredBillingMode;
  if (declared === undefined) {
    refusals.push(
      "no billing mode was declared; a live run must state whether it spends subscription usage or API credits, because those are different budgets belonging to different people",
    );
  } else if (declared === "subscription" && request.apiKeyPresent) {
    refusals.push(
      "billing mode was declared as subscription, but an Anthropic API key is present in the environment and the agent would bill API credits. Unset the key or declare api_credits; this runner will not switch budgets on your behalf. (To run on the machine's claude.ai login with the key deliberately stripped from the child sessions, declare claude_subscription.)",
    );
  } else if (declared === "api_credits" && !request.apiKeyPresent) {
    refusals.push(
      "billing mode was declared as api_credits, but no Anthropic API key is present, so the agent would bill subscription usage instead.",
    );
  }
  else if (declared === "claude_subscription" && !request.apiKeyPresent) {
    refusals.push(
      "billing mode claude_subscription runs the IMPLEMENTER on the machine's claude.ai login but its EVALUATOR on api_credits (the verifier constant; sub-c1 protocol), and no Anthropic API key is present for the evaluator to bill.",
    );
  }
  // With a key present, `claude_subscription` needs no further env check: the
  // key is stripped from the implementer's child env (the login carries it)
  // and kept for the evaluator's. The enforcement is the per-role strip plus
  // the recorded per-role proof, not an env assertion.

  const projectedBatchSpendUsd =
    Number.isFinite(estimate) && estimate >= 0 ? request.batchSpentUsd + estimate : request.batchSpentUsd;

  if (refusals.length > 0) {
    return {
      authorized: false,
      mode: "live",
      refusals,
      limits: null,
      billingMode: null,
      projectedBatchSpendUsd,
      summary: `REFUSED: ${refusals.length} condition(s) for a live paid run were not met. Nothing was executed.`,
    };
  }

  return {
    authorized: true,
    mode: "live",
    refusals: [],
    limits: {
      implementationUsd: implementationUsd as number,
      evaluatorUsd: evaluatorUsd as number,
      combinedUsd: combinedUsd as number,
      maxLiveRuns: maxLiveRuns as number,
      ...(admissionUsd !== undefined ? { forecastAdmissionUsd: admissionUsd } : {}),
    },
    billingMode: declared as BillingMode,
    projectedBatchSpendUsd,
    summary:
      admissionUsd !== undefined
        ? `AUTHORISED: run "${request.runId}" (${alreadyStarted + 1} of at most ${maxLiveRuns as number}), forecast admitted at $${estimate.toFixed(2)} against the $${admissionUsd.toFixed(2)} forecast-admission ceiling (admissibility only; it authorizes no spend); implementation session hard-capped at $${(implementationUsd as number).toFixed(2)}, evaluator at $${(evaluatorUsd as number).toFixed(2)}; batch worst-case booking $${(request.batchSpentUsd + (implementationUsd as number) + (evaluatorUsd as number)).toFixed(2)} of $${(combinedUsd as number).toFixed(2)}. Billing ${declared}.`
        : `AUTHORISED: run "${request.runId}" (${alreadyStarted + 1} of at most ${maxLiveRuns as number}), worst-case implementation $${estimate.toFixed(2)} against a $${(implementationUsd as number).toFixed(2)} ceiling, evaluator capped at $${(evaluatorUsd as number).toFixed(2)}; batch would reach $${projectedBatchSpendUsd.toFixed(2)} of $${(combinedUsd as number).toFixed(2)}. Billing ${declared}.`,
  };
}

/** Whether a session may start, and why not. */
export interface SessionAuthorization {
  allowed: boolean;
  /** The most this session may cost. */
  ceilingUsd: number;
  /** What is left of the combined budget before it starts. */
  remainingCombinedUsd: number;
  refusals: string[];
}

/** What happened when a finished session's ACTUAL cost met its ceiling. */
export interface SessionSettlement {
  withinLimit: boolean;
  actualUsd: number;
  ceilingUsd: number;
  /** True once a breach has poisoned the batch; nothing further may start. */
  batchExhausted: boolean;
  refusals: string[];
}

/**
 * THE BATCH LEDGER — three ceilings and a run count, remembered across a loop.
 *
 * Held in an object the caller threads through the batch rather than in a
 * module-level variable, so two batches in one process cannot contaminate each
 * other's budget — which matters as soon as the suite runs two in one worker.
 *
 * The two halves do different jobs, and only together do they add up to a
 * limit that means something (see the module header):
 *
 *   `authorize*` runs BEFORE a session and can prevent it. It is where the
 *   per-session ceiling and the remaining combined budget actually bite.
 *
 *   `settle*` runs AFTER, with the real number from the per-response ledger.
 *   It cannot un-spend an overrun. What it can do — and does — is refuse the
 *   record, mark the batch exhausted, and stop every session that would have
 *   come next, including this run's own evaluator.
 */
export class BenchmarkBudget {
  private spent = 0;
  private runsStarted = 0;
  private exhausted = false;
  private readonly breaches: string[] = [];

  constructor(private readonly limits: CostLimits) {}

  get spentUsd(): number {
    return this.spent;
  }

  get remainingCombinedUsd(): number {
    return Math.max(0, this.limits.combinedUsd - this.spent);
  }

  get liveRunsStarted(): number {
    return this.runsStarted;
  }

  /** True once a ceiling was breached. Terminal for the whole batch. */
  get batchExhausted(): boolean {
    return this.exhausted;
  }

  get breachReasons(): string[] {
    return [...this.breaches];
  }

  /**
   * May another run start at all?
   *
   * The run-count check is here rather than in `authorizePaidExecution` as
   * well as there: the guard sees one request at a time, and only the ledger
   * knows how many have already gone through it.
   */
  authorizeRun(estimatedImplementationUsd: number): SessionAuthorization {
    const refusals: string[] = [];
    if (this.exhausted) {
      refusals.push(
        `the batch is exhausted after a ceiling breach and will start nothing further: ${this.breaches[0] ?? "no reason recorded"}`,
      );
    }
    if (this.runsStarted >= this.limits.maxLiveRuns) {
      refusals.push(
        `${this.runsStarted} live run(s) have already started and the limit is ${this.limits.maxLiveRuns}`,
      );
    }
    // The same two modes as `authorizePaidExecution`, for the same reason —
    // this is the second place the admissibility inequality lives, and the two
    // must move together or a run admitted by one is refused by the other.
    const admission = this.limits.forecastAdmissionUsd;
    const admissionMode =
      typeof admission === "number" && Number.isFinite(admission) && admission > 0;
    // The evaluator's budget is reserved up front, so an implementation cannot
    // spend the money its own evaluation will need. Under an admission
    // ceiling the implementation's booking is its REAL hard cap — its own
    // ceiling, terminally enforced — rather than the model's forecast; the
    // admission value itself is booked nowhere.
    const needed = admissionMode
      ? this.limits.implementationUsd + this.limits.evaluatorUsd
      : estimatedImplementationUsd + this.limits.evaluatorUsd;
    if (needed > this.remainingCombinedUsd) {
      refusals.push(
        `this run needs $${needed.toFixed(2)} (${admissionMode ? "implementation ceiling" : "worst-case implementation"} plus its reserved evaluator ceiling) and only $${this.remainingCombinedUsd.toFixed(2)} of the combined budget remains`,
      );
    }
    if (admissionMode) {
      if (estimatedImplementationUsd > (admission as number)) {
        refusals.push(
          `the worst-case implementation forecast $${estimatedImplementationUsd.toFixed(2)} exceeds the forecast-admission ceiling $${(admission as number).toFixed(2)}; inadmissible (the admission ceiling authorizes no spend)`,
        );
      }
    } else if (estimatedImplementationUsd > this.limits.implementationUsd) {
      refusals.push(
        `the worst-case implementation cost $${estimatedImplementationUsd.toFixed(2)} exceeds the implementation ceiling $${this.limits.implementationUsd.toFixed(2)}`,
      );
    }
    if (refusals.length === 0) this.runsStarted += 1;
    return {
      allowed: refusals.length === 0,
      ceilingUsd: this.limits.implementationUsd,
      remainingCombinedUsd: this.remainingCombinedUsd,
      refusals,
    };
  }

  /** The implementation is finished and its real cost is known. */
  settleImplementation(actualUsd: number): SessionSettlement {
    return this.settle(actualUsd, this.limits.implementationUsd, "implementation");
  }

  /**
   * May the evaluator start?
   *
   * Called AFTER the implementation has settled, which is the whole reason
   * this is a stronger check than the pre-run reservation: by now the
   * implementation's actual cost is a fact rather than a forecast.
   */
  authorizeEvaluator(): SessionAuthorization {
    const refusals: string[] = [];
    if (this.exhausted) {
      refusals.push(
        `the implementation breached a ceiling, so its evaluation will not be started: ${this.breaches[0] ?? "no reason recorded"}`,
      );
    }
    if (this.limits.evaluatorUsd > this.remainingCombinedUsd) {
      refusals.push(
        `the evaluator ceiling $${this.limits.evaluatorUsd.toFixed(2)} exceeds the $${this.remainingCombinedUsd.toFixed(2)} left of the combined budget`,
      );
    }
    return {
      allowed: refusals.length === 0,
      ceilingUsd: this.limits.evaluatorUsd,
      remainingCombinedUsd: this.remainingCombinedUsd,
      refusals,
    };
  }

  /** The evaluator is finished and its real cost is known. */
  settleEvaluator(actualUsd: number): SessionSettlement {
    return this.settle(actualUsd, this.limits.evaluatorUsd, "evaluator");
  }

  private settle(actualUsd: number, ceilingUsd: number, kind: string): SessionSettlement {
    const spent = Number.isFinite(actualUsd) && actualUsd > 0 ? actualUsd : 0;
    this.spent += spent;
    const refusals: string[] = [];
    if (spent > ceilingUsd) {
      const reason = `the ${kind} session cost $${spent.toFixed(2)}, over its $${ceilingUsd.toFixed(2)} ceiling. The overrun cannot be undone; the batch is stopped so that nothing further is spent.`;
      refusals.push(reason);
      this.breaches.push(reason);
      this.exhausted = true;
    }
    if (this.spent > this.limits.combinedUsd) {
      const reason = `batch spend reached $${this.spent.toFixed(2)}, over the combined ceiling $${this.limits.combinedUsd.toFixed(2)}. Nothing further will be started.`;
      refusals.push(reason);
      this.breaches.push(reason);
      this.exhausted = true;
    }
    return {
      withinLimit: refusals.length === 0,
      actualUsd: spent,
      ceilingUsd,
      batchExhausted: this.exhausted,
      refusals,
    };
  }
}
