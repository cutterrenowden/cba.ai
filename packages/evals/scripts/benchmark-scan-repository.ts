/**
 * SCAN A REAL CHECKOUT AND PRINT WHAT THE EXTRACTOR ACTUALLY RETURNS.
 *
 * ===========================================================================
 * WHY THIS SCRIPT EXISTS
 * ===========================================================================
 *
 * `packages/evals/src/benchmark/measured-repositories.ts` contains repository
 * counts. Every one of them came out of this script, run against a real
 * checkout on a real machine. Nothing in that file was typed by hand, and this
 * is how a reader re-derives it rather than trusting it.
 *
 * ===========================================================================
 * WHY IT SCANS AN ARCHIVE EXTRACTION AND NOT THE WORKING TREE
 * ===========================================================================
 *
 * A working tree contains files git does not track, and the extractor's
 * exclusion list does not know about all of them. This repository is the
 * example: it carries `apps/client/.next-build`, `.next-e2e-error`,
 * `.next-measure` and four more sibling build directories, all gitignored, and
 * the extractor excludes `.next` but not `.next-build`. Scanning the working
 * tree would therefore count several hundred thousand lines of generated
 * Next.js output as source, and the resulting "measurement" would be a
 * measurement of whichever build harnesses had been run that week.
 *
 * So the default is ISOLATED: `git archive` the pinned commit into a temporary
 * directory and scan that. The scanned tree is then exactly the tracked
 * content at the sha, which is the only definition of "this repository at this
 * commit" that another machine can reproduce.
 *
 * `--working-tree` scans in place instead, and the output says which mode
 * produced it, because the two are not interchangeable.
 *
 * ===========================================================================
 * USAGE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals run benchmark:scan -- \
 *     --path=/absolute/path/to/checkout \
 *     --captured-at=2026-08-04 \
 *     [--rev=HEAD] \
 *     [--include=packages/evals/src/benchmark/**] [--exclude=**\/*.snap] \
 *     [--working-tree] [--out=some/file.json]
 *
 * `--captured-at` is REQUIRED and is a date the caller supplies: nothing in
 * the benchmark harness reads a clock, and a scan that stamped itself would
 * make two runs of this script disagree about a tree that had not changed.
 *
 * Output is JSON on stdout: the commit sha, the scan mode, the working-tree
 * cleanliness, and the signals. It contains no absolute path — the scanned
 * root is deliberately not echoed, on the same policy the extractor holds.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { extractRepositorySignals } from "@cba/integrations";
import type { RepositorySignals } from "@cba/core";

interface Args {
  repoPath: string;
  capturedAt: string;
  rev: string;
  includeGlobs: string[];
  excludeGlobs: string[];
  workingTree: boolean;
  out: string | null;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function parseArgs(argv: string[]): Args {
  let repoPath = "";
  let capturedAt = "";
  let rev = "HEAD";
  const includeGlobs: string[] = [];
  const excludeGlobs: string[] = [];
  let workingTree = false;
  let out: string | null = null;

  for (const arg of argv) {
    // pnpm forwards the `--` separator itself on some versions.
    if (arg === "--") continue;
    if (arg.startsWith("--path=")) repoPath = arg.slice("--path=".length);
    else if (arg.startsWith("--captured-at=")) capturedAt = arg.slice("--captured-at=".length);
    else if (arg.startsWith("--rev=")) rev = arg.slice("--rev=".length);
    else if (arg.startsWith("--include=")) includeGlobs.push(arg.slice("--include=".length));
    else if (arg.startsWith("--exclude=")) excludeGlobs.push(arg.slice("--exclude=".length));
    else if (arg === "--working-tree") workingTree = true;
    else if (arg.startsWith("--out=")) out = arg.slice("--out=".length);
    else throw new Error(`unrecognised argument "${arg}"`);
  }

  if (!repoPath) throw new Error("--path=<absolute path to a git checkout> is required");
  if (!ISO_DAY.test(capturedAt)) {
    throw new Error("--captured-at=YYYY-MM-DD is required; this script does not read a clock");
  }
  return { repoPath, capturedAt, rev, includeGlobs, excludeGlobs, workingTree, out };
}

function git(repoPath: string, args: string[]): string {
  return execFileSync("git", ["-C", repoPath, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

/**
 * Extract the pinned commit into a temp directory and return its path.
 *
 * `git archive` is read-only on the source repository: it creates no worktree,
 * moves no ref and writes nothing under `.git`.
 */
function extractArchive(repoPath: string, sha: string): { root: string; cleanup: () => void } {
  const root = mkdtempSync(path.join(tmpdir(), "cba-benchmark-scan-"));
  const tarPath = path.join(root, "tree.tar");
  const dest = path.join(root, "tree");
  mkdirSync(dest, { recursive: true });
  const archive = execFileSync("git", ["-C", repoPath, "archive", "--format=tar", sha], {
    maxBuffer: 1024 * 1024 * 1024,
  });
  writeFileSync(tarPath, archive);
  // Extracted from `dest` with a RELATIVE archive name on purpose: GNU tar
  // reads a Windows absolute path (`C:\...`) as `host:path` and tries to open
  // a network connection to a host called "C".
  execFileSync("tar", ["-xf", path.join("..", "tree.tar")], { cwd: dest, stdio: "ignore" });
  return { root: dest, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

/** The contract's vocabulary for a scan. `connected_repository` is the core's. */
function toBenchmarkSignals(signals: RepositorySignals) {
  return {
    provenance: "scanned" as const,
    capturedAt: signals.capturedAt,
    sourceFileCount: signals.sourceFileCount,
    totalLinesOfCode: signals.totalLinesOfCode,
    linesOfCodeByLanguage: signals.linesOfCodeByLanguage,
    packageCount: signals.packageCount,
    deployableServiceCount: signals.deployableServiceCount,
    monorepo: signals.monorepo,
    dependencyCount: signals.dependencyCount,
    dependencyDepth: signals.dependencyDepth,
    testFileCount: signals.testFileCount,
    buildSystems: signals.buildSystems,
    changeSurfaceFileCount: signals.changeSurfaceFileCount,
    notes: signals.notes,
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  const sha = git(args.repoPath, ["rev-parse", args.rev]);
  const workingTreeDirtyFiles = git(args.repoPath, ["status", "--porcelain"])
    .split("\n")
    .filter((line) => line.trim().length > 0).length;

  let root = args.repoPath;
  let cleanup = () => {};
  if (!args.workingTree) {
    const extracted = extractArchive(args.repoPath, sha);
    root = extracted.root;
    cleanup = extracted.cleanup;
  }

  try {
    const signals = await extractRepositorySignals({
      rootPath: root,
      capturedAt: args.capturedAt,
      ...(args.includeGlobs.length > 0
        ? {
            changeSurface: {
              includeGlobs: args.includeGlobs,
              ...(args.excludeGlobs.length > 0 ? { excludeGlobs: args.excludeGlobs } : {}),
            },
          }
        : {}),
    });

    const result = {
      commitSha: sha,
      capturedAt: args.capturedAt,
      scanMode: args.workingTree ? "working_tree" : "git_archive_extract",
      workingTreeDirtyFiles,
      changeSurface:
        args.includeGlobs.length > 0
          ? { includeGlobs: args.includeGlobs, excludeGlobs: args.excludeGlobs }
          : null,
      signals: toBenchmarkSignals(signals),
    };

    const json = `${JSON.stringify(result, null, 2)}\n`;
    if (args.out) {
      mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
      writeFileSync(path.resolve(args.out), json, "utf8");
    }
    process.stdout.write(json);
  } finally {
    cleanup();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${(error as Error).message}\n`);
  process.exitCode = 1;
});
