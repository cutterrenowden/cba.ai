/**
 * SEMVER RUN-1 FREE GATE PROOF (no paid calls, no slots): run the REAL setup
 * path — prepareIsolatedCheckout in live mode (clone from the local
 * semver-checkout, pinned checkout, install, WARMUP, baseline commit) — into
 * benchmark-checkouts/semver-gate-proof, then run the exact frozen acceptance
 * commands as the counted baseline. Expect, per
 * docs/review/2026-08-15-calibration-phase/decision/semver-prespend.md §3:
 *
 *   - setup prepared at pin 6e05b76, HEAD verified;
 *   - scoped `npx tap --reporter=tap test/ranges/subset.js`: exit 0,
 *     95 passing assert lines (parseTestCount's TAP branch), subset.js
 *     coverage row 100/100/100/100;
 *   - full `npx tap -j1 --reporter=tap` TWICE: exit 0, 10,471 passing assert
 *     lines each, zero "not ok", and CANONICALLY byte-identical (strip ANSI +
 *     timings + assert indices, sort) — the determinism x2 gate; the raw
 *     stream is known order-unstable, which is why acceptance keys on counts;
 *   - zero agent edits (git status clean vs the setup baseline).
 *
 * Logs to benchmark-checkouts/semver-gate-proof.log. Exits nonzero on any
 * gate miss, so a caller cannot read a half-passed proof as a pass.
 */
import { appendFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { nodeRunnerHost } from "../src/benchmark/auto/node-host";
import { prepareIsolatedCheckout } from "../src/benchmark/auto/workspace";
import { parseTestCount } from "../src/benchmark/auto/acceptance";

const ROOT = "C:/Users/fenlei/Downloads/cba/cba-ai-layer1";
const SOURCE = "C:/Users/fenlei/Downloads/cba/semver-checkout";
const PIN = "6e05b7637396ac66522cff8731f07cfe0ef49a29";
const DEST = join(ROOT, "benchmark-checkouts", "semver-gate-proof");
const LOG = join(ROOT, "benchmark-checkouts", "semver-gate-proof.log");
const log = (line: string) => appendFileSync(LOG, `${line}\n`);

const failures: string[] = [];
function gate(name: string, ok: boolean, evidence: string) {
  log(`${ok ? "PASS" : "FAIL"} ${name}: ${evidence}`);
  if (!ok) failures.push(name);
}

/**
 * Canonical form of a tap stream: ANSI stripped, timings stripped, assertion
 * indices removed (tap's parallel bin test renumbers run-to-run), lines
 * sorted. Two runs of the same tree must agree on this form exactly.
 */
function canonical(output: string): string {
  return output
    .replace(/\x1b\[[0-9;]*m/g, "")
    .replace(/# time=[0-9.]+m?s/g, "")
    .split("\n")
    .map((line) => line.replace(/^(\s*)(not )?ok \d+( -)?/, "$1$2ok$3"))
    .filter((line) => !line.startsWith("# time"))
    .sort()
    .join("\n");
}

async function main() {
  rmSync(DEST, { recursive: true, force: true });
  writeFileSync(LOG, "");
  const host = nodeRunnerHost();

  // The real setup path. npm install rather than npm ci: semver commits no
  // lockfile and its .npmrc sets package-lock=false; the pre-spend package
  // records install determinism TODAY (two independent installs resolved
  // identical trees) and requires the freeze to pin a generated lockfile.
  const checkout = await prepareIsolatedCheckout(host, {
    source: SOURCE,
    destination: DEST,
    commitSha: PIN,
    installCommand: { command: "npm", args: ["install", "--no-audit", "--no-fund"] },
    warmupCommand: { command: "npx", args: ["tap"] },
    warmupTimeoutMs: 10 * 60 * 1000,
    installTimeoutMs: 10 * 60 * 1000,
    mode: "live",
  });
  log(`prepared: ${checkout.prepared} | head: ${checkout.verifiedHeadSha} | setup: ${checkout.setupCommitSha}`);
  log(`refusals: ${JSON.stringify(checkout.refusals)}`);
  const warmup = checkout.steps.find((step) => step.description.includes("warm-up"));
  log(`warmup: exit ${warmup?.result?.exitCode} timedOut ${warmup?.result?.timedOut}`);
  if (!checkout.prepared) throw new Error("setup did not prepare");
  gate("pin", checkout.verifiedHeadSha === PIN, `HEAD ${checkout.verifiedHeadSha}`);

  // Counted baseline 1: the exact frozen scoped command.
  const scoped = await host.run({
    command: "npx",
    args: ["tap", "--reporter=tap", "test/ranges/subset.js"],
    cwd: DEST,
    timeoutMs: 10 * 60 * 1000,
  });
  const scopedOut = `${scoped.stdout}\n${scoped.stderr}`;
  const scopedCount = parseTestCount(scopedOut);
  gate("scoped-exit", scoped.exitCode === 0, `exit ${scoped.exitCode} in ${Math.round(scoped.durationSeconds)}s`);
  gate("scoped-count-95", scopedCount === 95, `parseTestCount ${scopedCount}`);
  gate(
    "scoped-coverage-100",
    /subset\.js\s*\|\s*100(\.\d+)?\s*\|\s*100(\.\d+)?\s*\|\s*100(\.\d+)?\s*\|\s*100/.test(
      scopedOut.replace(/\x1b\[[0-9;]*m/g, ""),
    ),
    "subset.js istanbul row",
  );

  // Counted baseline 2 and determinism x2: the exact frozen full command.
  const full1 = await host.run({
    command: "npx",
    args: ["tap", "-j1", "--reporter=tap"],
    cwd: DEST,
    timeoutMs: 10 * 60 * 1000,
  });
  const full2 = await host.run({
    command: "npx",
    args: ["tap", "-j1", "--reporter=tap"],
    cwd: DEST,
    timeoutMs: 10 * 60 * 1000,
  });
  const out1 = `${full1.stdout}\n${full1.stderr}`;
  const out2 = `${full2.stdout}\n${full2.stderr}`;
  const count1 = parseTestCount(out1);
  const count2 = parseTestCount(out2);
  gate("full-exit-x2", full1.exitCode === 0 && full2.exitCode === 0, `exits ${full1.exitCode}/${full2.exitCode} in ${Math.round(full1.durationSeconds)}s/${Math.round(full2.durationSeconds)}s`);
  gate("full-count-10471-x2", count1 === 10_471 && count2 === 10_471, `parseTestCount ${count1}/${count2}`);
  gate(
    "full-zero-notok-x2",
    !/^\s*not ok/m.test(out1) && !/^\s*not ok/m.test(out2),
    "no 'not ok' line in either run",
  );
  gate(
    "full-canonical-determinism-x2",
    canonical(out1) === canonical(out2),
    "canonical forms byte-identical",
  );

  const status = await host.run({ command: "git", args: ["-C", DEST, "status", "--porcelain"] });
  gate("zero-edits", status.stdout.trim() === "", `git status "${status.stdout.trim()}"`);

  if (failures.length > 0) {
    log(`GATE PROOF FAILED: ${failures.join(", ")}`);
    process.exit(1);
  }
  log("GATE PROOF COMPLETE: all gates passed");
}
main().catch((error) => {
  log(`FAILED: ${error.message}`);
  process.exit(1);
});
