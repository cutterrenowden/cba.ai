/**
 * EXPERIMENT 4 FREE GATE PROOF (no paid calls, no slots): run the REAL
 * setup path - prepareIsolatedCheckout in live mode (clone, pinned
 * checkout, install, WARMUP, baseline commit) - into the new DOTLESS
 * checkout root, then run the exact frozen acceptance commands once, as
 * the first counted run. Expect: setup prepared; npm test 1260 passing,
 * exit 0; npm run lint exit 0; zero agent edits (git status clean vs
 * baseline). Logs to a file.
 */
import { appendFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { nodeRunnerHost } from "../src/benchmark/auto/node-host";
import { prepareIsolatedCheckout } from "../src/benchmark/auto/workspace";

const ROOT = "C:/Users/fenlei/Downloads/cba/cba-ai-layer1";
const DEST = join(ROOT, "benchmark-checkouts", "exp4-gate-proof");
const LOG = join(ROOT, "benchmark-checkouts", "gate-proof-setup.log");
const log = (line: string) => appendFileSync(LOG, `${line}\n`);

async function main() {
  rmSync(DEST, { recursive: true, force: true });
  writeFileSync(LOG, "");
  const host = nodeRunnerHost();

  const checkout = await prepareIsolatedCheckout(host, {
    source: "C:/Users/fenlei/Downloads/cba/express-checkout",
    destination: DEST,
    commitSha: "a3714473feb3d2908add734d340e7755fd85e0a3",
    installCommand: { command: "npm", args: ["install", "--no-audit", "--no-fund"] },
    warmupCommand: { command: "npm", args: ["test"] },
    warmupTimeoutMs: 10 * 60 * 1000,
    installTimeoutMs: 10 * 60 * 1000,
    mode: "live",
  });
  log(`prepared: ${checkout.prepared} | head: ${checkout.verifiedHeadSha} | setup: ${checkout.setupCommitSha}`);
  log(`refusals: ${JSON.stringify(checkout.refusals)}`);
  const warmup = checkout.steps.find((step) => step.description.includes("warm-up"));
  const warmupOut = `${warmup?.result?.stdout ?? ""}${warmup?.result?.stderr ?? ""}`;
  const warmupCount = /(\d+)\s+passing/.exec(warmupOut);
  log(`warmup: exit ${warmup?.result?.exitCode} timedOut ${warmup?.result?.timedOut} passing ${warmupCount?.[1] ?? "none"}`);
  if (!checkout.prepared) throw new Error("setup did not prepare");

  // The first COUNTED acceptance run, exact frozen commands.
  const test = await host.run({ command: "npm", args: ["test"], cwd: DEST, timeoutMs: 10 * 60 * 1000 });
  const count = /(\d+)\s+passing/.exec(test.stdout + test.stderr);
  const failing = /(\d+)\s+failing/.exec(test.stdout + test.stderr);
  log(`counted npm test: exit ${test.exitCode} timedOut ${test.timedOut} in ${Math.round(test.durationSeconds)}s | passing ${count?.[1]} failing ${failing?.[1] ?? 0}`);

  const lint = await host.run({ command: "npm", args: ["run", "lint"], cwd: DEST, timeoutMs: 10 * 60 * 1000 });
  log(`lint: exit ${lint.exitCode}`);

  const status = await host.run({ command: "git", args: ["-C", DEST, "status", "--porcelain"] });
  log(`git status vs baseline: "${status.stdout.trim()}" (empty = zero edits)`);
  log("GATE PROOF COMPLETE");
}
main().catch((error) => { log(`FAILED: ${error.message}`); process.exit(1); });
