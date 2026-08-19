/**
 * PAID-RUN AUTHORIZATION: the owner's run-count grant, enforced in code.
 *
 * Why this file exists. On 2026-08-09 the owner authorized the size-axis
 * experiment with the words "perform at most ONE paid execution from that
 * prepared state" — and the orchestrator, whose own pre-registered design
 * said "up to two more repetitions may run autonomously", executed three.
 * Every dollar ceiling held; the RUN COUNT did not, because run count was
 * governed by interpretation instead of by a counter. Interpretation is
 * exactly what this workstream's budget machinery exists to remove, and the
 * experiment ledger already removes it for dollars: worst case booked to
 * disk before anything spawns, refusal outside model judgment. This module
 * does the same for the number of live executions.
 *
 * The rule: a live benchmark invocation must CONSUME one slot of an OPEN
 * authorization covering its task before it may reserve a cent. No open
 * authorization with quota remaining — no paid run, regardless of how any
 * design document reads. A new grant enters the system only as a committed
 * edit to the authorizations file quoting the grant's operative words.
 *
 * The slot is consumed (written to disk) BEFORE the experiment-budget
 * reservation, so the failure direction is conservative: a run refused
 * after consumption burns a slot and spends nothing; the defect this
 * prevents — spending without a slot — is not reachable.
 *
 * Closed entries are documentation: they record history (including the
 * unauthorized expansion this module answers for) and authorize nothing.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { BENCHMARK_RESULTS_DIR } from "./store";

export const PAID_RUN_AUTHORIZATIONS_PATH = join(
  BENCHMARK_RESULTS_DIR,
  "..",
  "paid-run-authorizations.json",
);

export interface PaidRunConsumption {
  runId: string;
  startedAt: string;
}

export interface PaidRunAuthorization {
  id: string;
  /** Who granted it. For this experiment: "owner". */
  grantedBy: string;
  /** ISO day of the grant. */
  grantedOn: string;
  /** Task ids the grant covers. A live run of any other task cannot use it. */
  scopeTaskIds: string[];
  /** Total live invocations chargeable under this grant. */
  maxLiveExecutions: number;
  /** One entry per live invocation, appended before the spend reservation. */
  consumed: PaidRunConsumption[];
  /** The grant's operative words, quoted — so the counter and the grant can be audited against each other. */
  note: string;
  /** A closed entry authorizes nothing regardless of remaining quota. */
  closed?: boolean;
  /**
   * Grants sharing an aggregate settled-spend cap name the same group; the
   * cap is enforced against the experiment ledger's SETTLED actuals for the
   * group's consumed runIds (owner: "hard aggregate spend cap", auth-6).
   */
  aggregateGroupId?: string;
  aggregateCapUsd?: number;
}

export interface AggregateGroupState {
  groupId: string;
  capUsd: number;
  settledUsd: number;
  largestSettledUsd: number;
  settledRunCount: number;
  remainingPlannedExecutions: number;
}

/**
 * The group's settled spend against its cap, from the ledger's actuals.
 * Ledger entries still merely RESERVED (crash before settle) are counted at
 * their reservation — the conservative direction.
 */
export function aggregateGroupState(
  groupId: string,
  ledger: {
    entries: Array<{ runId?: string; actualUsd: number | null; maxExposureUsd: number; status: string }>;
  },
  path: string = PAID_RUN_AUTHORIZATIONS_PATH,
): AggregateGroupState {
  const file = readPaidRunAuthorizations(path);
  const members = file.authorizations.filter((auth) => auth.aggregateGroupId === groupId);
  const capUsd = Math.min(
    ...members.map((auth) => auth.aggregateCapUsd ?? Number.POSITIVE_INFINITY),
  );
  const runIds = new Set(members.flatMap((auth) => auth.consumed.map((row) => row.runId)));
  let settledUsd = 0;
  let largestSettledUsd = 0;
  let settledRunCount = 0;
  for (const entry of ledger.entries) {
    if (entry.runId === undefined || !runIds.has(entry.runId)) continue;
    const amount =
      entry.status === "settled" && entry.actualUsd !== null ? entry.actualUsd : entry.maxExposureUsd;
    settledUsd += amount;
    largestSettledUsd = Math.max(largestSettledUsd, amount);
    settledRunCount += 1;
  }
  const remainingPlannedExecutions = members
    .filter((auth) => auth.closed !== true)
    .reduce((sum, auth) => sum + Math.max(0, auth.maxLiveExecutions - auth.consumed.length), 0);
  return { groupId, capUsd, settledUsd, largestSettledUsd, settledRunCount, remainingPlannedExecutions };
}

export interface PaidRunAuthorizationFile {
  authorizations: PaidRunAuthorization[];
}

export function readPaidRunAuthorizations(
  path: string = PAID_RUN_AUTHORIZATIONS_PATH,
): PaidRunAuthorizationFile {
  if (!existsSync(path)) {
    // No file means nothing was ever granted. Refusing here (by returning an
    // empty grant set) is the intended behaviour, not an error: the file is
    // created by a human recording a grant, never by the runner.
    return { authorizations: [] };
  }
  const parsed = JSON.parse(readFileSync(path, "utf8")) as PaidRunAuthorizationFile;
  if (!Array.isArray(parsed.authorizations)) {
    throw new Error(`${path} is not a paid-run authorization file: no "authorizations" array`);
  }
  for (const auth of parsed.authorizations) {
    if (
      typeof auth.id !== "string" ||
      typeof auth.maxLiveExecutions !== "number" ||
      !Array.isArray(auth.scopeTaskIds) ||
      !Array.isArray(auth.consumed)
    ) {
      throw new Error(
        `${path}: authorization entry is malformed (id/maxLiveExecutions/scopeTaskIds/consumed); refusing to guess`,
      );
    }
  }
  return parsed;
}

export type PaidRunAuthorizationResult =
  | { allowed: true; authorizationId: string; remainingAfter: number }
  | { allowed: false; refusal: string };

/**
 * Consume one live-execution slot for `runId`, or refuse.
 *
 * Deterministic by construction: the first open entry covering the task with
 * quota remaining is consumed; "how many runs the design implies" is not an
 * input. Every live invocation consumes a slot — a retry of the same run id
 * is a new paid attempt and costs a new slot.
 */
export function consumePaidRunAuthorization(options: {
  taskId: string;
  runId: string;
  startedAt: string;
  path?: string;
}): PaidRunAuthorizationResult {
  const path = options.path ?? PAID_RUN_AUTHORIZATIONS_PATH;
  const file = readPaidRunAuthorizations(path);
  const open = file.authorizations.filter(
    (auth) => auth.closed !== true && auth.scopeTaskIds.includes(options.taskId),
  );
  const available = open.find((auth) => auth.consumed.length < auth.maxLiveExecutions);
  if (!available) {
    const exhausted = open
      .map((auth) => `"${auth.id}" (${auth.consumed.length}/${auth.maxLiveExecutions} consumed)`)
      .join(", ");
    return {
      allowed: false,
      refusal:
        `no open paid-run authorization covers task "${options.taskId}" with quota remaining` +
        (open.length > 0 ? ` — matching grants are exhausted: ${exhausted}` : "") +
        `. A live run requires a committed authorization entry in ${path} quoting the owner's grant. ` +
        "This counter exists because a one-run grant was once expanded to three by interpretation; " +
        "it is not overridable from the command line.",
    };
  }
  available.consumed.push({ runId: options.runId, startedAt: options.startedAt });
  writeFileSync(path, `${JSON.stringify(file, null, 2)}\n`, "utf8");
  return {
    allowed: true,
    authorizationId: available.id,
    remainingAfter: available.maxLiveExecutions - available.consumed.length,
  };
}
