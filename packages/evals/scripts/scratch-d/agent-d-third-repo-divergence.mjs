// Agent D scratch: predicted C2d-vs-C6 divergence per third-repo candidate.
// Standardized probe task: 2h human-equivalent, 1 item, test-expansion shape,
// N_req = 11 (regime median). Constants from the frozen forecasts (division-
// verified in agent-d-round2-verify.mjs [2]) and the round-2/3 candidates:
//   C2d  = production frozen forecast / 5.16  (repo enters via the mapping LEVEL)
//   C6   = floor+budget request chain          (repo-blind; B task-keyed)
//   C6i  = C6 with the mapping demoted to the INCREMENT (slope 0..11k/decade)
// Discrimination is quoted in sigma at k measured runs using corpus spreads:
//   median context/request geoSD 1.12  (sd_ln 0.113)  — replicate term, /sqrt(k)
//   exploration-budget term sd_ln ~0.14 on plateau     — task-level, effective
//     n=1 across reps of ONE task (E's overnight code-review fix): the C6-side
//     plateau prediction depends on B, whose between-task spread (express vs
//     cba test-expansion budgets: ln(64,883/56,436) = 0.140) does not shrink
//     by rerunning the same task. Honest power = signal/sqrt(0.14^2 + 0.113^2/k).
//   first-request context  geoSD 1.008 (sd_ln floored at 0.08, sentinel floor)
//     — mechanical confirmation of the harness floor, NOT an independent C2d
//     test (the mapping predicts a mid-session average, not an opening context).
//   total tokens replicate sd_ln ~0.235 (C's noise floor)
const SD_MEAS = 0.113; // median-context replicate (within-task) log-sd
const SD_BUDGET = 0.14; // task-level budget term on plateau; n=1 across reps

const ITER = 1.3 * 1.12;
const LOOPS_2H = 32; // division-verified: every frozen 2h forecast = 32 loops
const C2D_DIVISOR = 5.16;
const C0_FLOOR = 39_484;
const OMEGA = 900;
const N_REQ = 11;
const B_TEST_EXPANSION = 16_952; // express task-group median (B = last-first)
const B_CBA_TESTEXP = 25_399; // globtoregexp median — task/repo ambiguity bracket
const INC_SLOPE_MAX = 11_000; // per decade, upper bound from cba-express delta

const mappedCtx = (loc, packages, monorepo) => {
  const base = 50_000 + 20_000 * Math.log10(loc / 60_000);
  const structural =
    packages > 1
      ? 1 + 0.25 * Math.min(1, Math.log10(packages) / Math.log10(20))
      : monorepo
        ? 1.125
        : 1;
  return Math.min(Math.max(base * structural, 15_000), 200_000);
};

const c2dTokens = (ctx) => (LOOPS_2H * (6_000 * ITER + ctx * 1.12 + 10_000 * ITER + 2_500 * ITER)) / C2D_DIVISOR;
const c6Tokens = (b) => N_REQ * (C0_FLOOR + b + OMEGA);

const candidates = [
  { name: "semver", loc: 6_917, packages: 1, monorepo: false },
  { name: "iconv-lite", loc: 11_657, packages: 1, monorepo: false },
  { name: "dayjs", loc: 19_844, packages: 1, monorepo: false },
  { name: "express (ref)", loc: 21_478, packages: 1, monorepo: false },
  { name: "date-fns", loc: 108_997, packages: 1, monorepo: false },
  { name: "cba (ref)", loc: 112_738, packages: 12, monorepo: true },
  { name: "vue-core", loc: 159_235, packages: 13, monorepo: true },
  { name: "eslint", loc: 539_997, packages: 1, monorepo: false },
];

const f = (n) => Math.round(n).toLocaleString("en-US");
console.log(
  "candidate        LOC       mappedCtx  C2d-tok   C6-tok    |lnDiv|tok  ctxMap-vs-plateau  firstReq-vs-floor  3-run power",
);
for (const c of candidates) {
  const ctx = mappedCtx(c.loc, c.packages, c.monorepo);
  const c2d = c2dTokens(ctx);
  const c6 = c6Tokens(B_TEST_EXPANSION);
  const c6iMax = c6Tokens(
    B_TEST_EXPANSION + INC_SLOPE_MAX * Math.log10(c.loc / 21_478),
  );
  const plateau = C0_FLOOR + B_TEST_EXPANSION;
  const tokDiv = Math.abs(Math.log(c2d / c6));
  const ctxDiv = Math.abs(Math.log(ctx / plateau));
  const firstDiv = Math.abs(Math.log(ctx / C0_FLOOR));
  // Replicate-only figure (the round-1 overstatement, kept for the record)
  // vs the honest figure with the task-level budget term at effective n=1.
  const sigma3ReplicateOnly = (ctxDiv / SD_MEAS) * Math.sqrt(3);
  const sigma3 = ctxDiv / Math.sqrt(SD_BUDGET ** 2 + SD_MEAS ** 2 / 3);
  console.log(
    `${c.name.padEnd(16)} ${String(c.loc).padStart(7)}  ${f(ctx).padStart(8)}  ${f(c2d).padStart(8)}  ${f(c6).padStart(8)}  ${tokDiv.toFixed(2).padStart(9)}  ${ctxDiv.toFixed(2).padStart(12)} (${(ctx / plateau).toFixed(2)}x)  ${firstDiv.toFixed(2).padStart(10)} (${(ctx / C0_FLOOR).toFixed(2)}x)  ${sigma3.toFixed(1).padStart(5)} sigma (repl-only ${sigma3ReplicateOnly.toFixed(1)})`,
  );
  if (c.name === "eslint" || c.name === "vue-core") {
    console.log(
      `${"".padEnd(16)} C6+increment(max slope): ${f(c6iMax)} tokens — C2d-vs-C6i |ln| ${Math.abs(Math.log(c2d / c6iMax)).toFixed(2)} (increment slope is what a run here pins)`,
    );
  }
}
console.log(
  "\nBracket check with cba-task-type budget (B=25.4k): C6 tokens =",
  f(c6Tokens(B_CBA_TESTEXP)),
  "— the task-type B ambiguity spans",
  `${(c6Tokens(B_CBA_TESTEXP) / c6Tokens(B_TEST_EXPANSION)).toFixed(2)}x, smaller than every strong candidate's C2d divergence below 12k LOC.`,
);
