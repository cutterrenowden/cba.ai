/**
 * HOLDOUTS — and the one mistake they exist to prevent.
 *
 * ===========================================================================
 * THE MISTAKE
 * ===========================================================================
 *
 * "Do not place repeated runs of the same task in both training and testing."
 *
 * Two executions of an identical task on an identical commit differ only by
 * agent nondeterminism. A model fitted on run 1 and scored on run 2 is being
 * scored on how reproducible the agent is, not on how well the model
 * generalises — and the score comes out excellent. It is the most flattering
 * way to evaluate a calibration and it measures nothing.
 *
 * So every split here is GROUP-AWARE. `groupId` names a task's repetitions,
 * splits move whole groups, and `splitIsClean` re-checks the result rather
 * than trusting the splitter. The check is separate from the splitter on
 * purpose: a future split strategy that forgets the rule fails a test it did
 * not have to remember to write.
 *
 * ===========================================================================
 * THE TIME SPLIT IS THE SUBTLE ONE
 * ===========================================================================
 *
 * A naive time split assigns each OBSERVATION by its own date, and repetitions
 * of one task recorded either side of the cutoff land on opposite sides — the
 * exact leak, reintroduced by the split that looks most rigorous. So a group is
 * assigned by its EARLIEST observation and moves whole.
 */
import type { CalibrationDriver, DriverObservation } from "./observations";

export const HOLDOUT_STRATEGIES = ["repository", "task", "time"] as const;
export type HoldoutStrategy = (typeof HOLDOUT_STRATEGIES)[number];

export const HOLDOUT_STRATEGY_LABELS: Record<HoldoutStrategy, string> = {
  repository: "held out by repository — can the model generalise to a codebase it never saw?",
  task: "held out by task — can it generalise to work it never saw, in a codebase it may have?",
  time: "held out by time — does a model fitted on the past predict the future?",
};

export interface HoldoutSplit {
  strategy: HoldoutStrategy;
  train: DriverObservation[];
  test: DriverObservation[];
  /** Group ids on each side, so a leak is visible without recomputing it. */
  trainGroups: string[];
  testGroups: string[];
  /** Non-null when the split could not be made. */
  unavailableReason: string | null;
}

/** Group ids present in both halves. Empty is the only acceptable value. */
export function leakedGroups(split: HoldoutSplit): string[] {
  const test = new Set(split.testGroups);
  return split.trainGroups.filter((group) => test.has(group)).sort();
}

export function splitIsClean(split: HoldoutSplit): boolean {
  return leakedGroups(split).length === 0;
}

function groupsOf(observations: DriverObservation[]): string[] {
  return [...new Set(observations.map((row) => row.groupId))].sort();
}

/**
 * The key a strategy partitions on.
 *
 * Every one of these is coarser than or equal to `groupId`, which is what
 * makes the group guarantee hold: `groupId` is `repository:task`, so
 * partitioning by repository or by task can never cut a group in half. The
 * time strategy is not coarser and is handled separately.
 */
function partitionKey(strategy: HoldoutStrategy, observation: DriverObservation): string {
  switch (strategy) {
    case "repository":
      return observation.repositoryId;
    case "task":
      return observation.taskId;
    case "time":
      return observation.groupId;
  }
}

export interface SplitOptions {
  strategy: HoldoutStrategy;
  /** Fraction of PARTITIONS (not rows) held out. */
  testFraction?: number;
  /** For the time strategy: everything on or after this ISO day is the test set. */
  cutoffDay?: string;
  /** Minimum partitions required before a split is attempted at all. */
  minimumPartitions?: number;
}

export const DEFAULT_TEST_FRACTION = 0.3;
export const DEFAULT_MINIMUM_PARTITIONS = 3;

/**
 * Split observations into a training set and an untouched holdout.
 *
 * Deterministic: partitions are sorted and the last N are held out. No
 * randomness anywhere — a holdout that moved between two runs of the same
 * experiment would make the two incomparable, and seeding a shuffle is a
 * second thing to get wrong for no benefit at this corpus size.
 */
export function splitObservations(
  observations: DriverObservation[],
  options: SplitOptions,
): HoldoutSplit {
  const strategy = options.strategy;
  const minimum = options.minimumPartitions ?? DEFAULT_MINIMUM_PARTITIONS;

  if (observations.length === 0) {
    return emptySplit(strategy, "there are no observations to split");
  }

  if (strategy === "time") {
    return timeSplit(observations, options);
  }

  const keys = [...new Set(observations.map((row) => partitionKey(strategy, row)))].sort();
  if (keys.length < minimum) {
    return emptySplit(
      strategy,
      `a ${strategy} holdout needs at least ${minimum} distinct ${strategy} values and this corpus has ${keys.length}. A holdout drawn from fewer would be a single ${strategy}'s idiosyncrasies wearing the name of a generalisation test.`,
    );
  }

  const testCount = Math.max(1, Math.round(keys.length * (options.testFraction ?? DEFAULT_TEST_FRACTION)));
  const testKeys = new Set(keys.slice(keys.length - testCount));
  const test = observations.filter((row) => testKeys.has(partitionKey(strategy, row)));
  const train = observations.filter((row) => !testKeys.has(partitionKey(strategy, row)));

  return {
    strategy,
    train,
    test,
    trainGroups: groupsOf(train),
    testGroups: groupsOf(test),
    unavailableReason: null,
  };
}

/**
 * The time split, with the group rule applied BEFORE the date rule.
 *
 * A group's side is decided by its earliest observation, and every row in the
 * group follows it — including rows dated after the cutoff. That is the whole
 * point: the alternative puts run 1 of a task in training and run 2 in
 * testing, which is the leak the module header describes.
 */
function timeSplit(observations: DriverObservation[], options: SplitOptions): HoldoutSplit {
  const dated = observations.filter((row) => row.observedOn !== null);
  if (dated.length !== observations.length) {
    return emptySplit(
      "time",
      `${observations.length - dated.length} observation(s) carry no date, so a time-based holdout cannot place them. They are not defaulted to either side.`,
    );
  }

  const earliestByGroup = new Map<string, string>();
  for (const row of observations) {
    const day = row.observedOn as string;
    const current = earliestByGroup.get(row.groupId);
    if (current === undefined || day < current) earliestByGroup.set(row.groupId, day);
  }

  const days = [...new Set(earliestByGroup.values())].sort();
  const minimum = options.minimumPartitions ?? DEFAULT_MINIMUM_PARTITIONS;
  if (days.length < minimum) {
    return emptySplit(
      "time",
      `a time holdout needs at least ${minimum} distinct group start days and this corpus has ${days.length}`,
    );
  }

  const cutoff =
    options.cutoffDay ??
    days[Math.max(1, days.length - Math.max(1, Math.round(days.length * (options.testFraction ?? DEFAULT_TEST_FRACTION))))];

  const testGroups = new Set(
    [...earliestByGroup.entries()]
      .filter(([, day]) => day >= cutoff)
      .map(([group]) => group),
  );
  if (testGroups.size === 0 || testGroups.size === earliestByGroup.size) {
    return emptySplit(
      "time",
      `the cutoff ${cutoff} puts every group on one side; there is nothing to hold out`,
    );
  }

  const test = observations.filter((row) => testGroups.has(row.groupId));
  const train = observations.filter((row) => !testGroups.has(row.groupId));

  return {
    strategy: "time",
    train,
    test,
    trainGroups: groupsOf(train),
    testGroups: groupsOf(test),
    unavailableReason: null,
  };
}

function emptySplit(strategy: HoldoutStrategy, reason: string): HoldoutSplit {
  return {
    strategy,
    train: [],
    test: [],
    trainGroups: [],
    testGroups: [],
    unavailableReason: reason,
  };
}

/** Observations for one driver. */
export function forDriver(
  observations: DriverObservation[],
  driver: CalibrationDriver,
): DriverObservation[] {
  return observations.filter((row) => row.driver === driver);
}
