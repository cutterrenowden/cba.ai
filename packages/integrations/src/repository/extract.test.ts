/**
 * The extractor's job is to produce numbers that are honest about a codebase
 * without carrying anything a policy would object to. Both halves are tested:
 * the counts must be right, and the exclusions must hold — a JavaScript
 * project's `node_modules` is routinely a hundred times its own source, so
 * counting it would classify every small service as a very large codebase and
 * inflate its forecast to match.
 */
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { extractRepositorySignals, fixtureRepositoryExtractor, localRepositoryExtractor } from "./extract";

let root: string;

async function file(relative: string, content: string): Promise<void> {
  const full = join(root, relative);
  await mkdir(join(full, ".."), { recursive: true });
  await writeFile(full, content, "utf8");
}

/** `n` lines of something that looks like source. */
const lines = (n: number) => `${Array.from({ length: n }, (_, i) => `line ${i}`).join("\n")}\n`;

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "cba-repo-extract-"));

  // Real source, in two languages, across two packages.
  await file("packages/api/src/server.ts", lines(100));
  await file("packages/api/src/routes.ts", lines(50));
  await file(
    "packages/api/package.json",
    JSON.stringify({ dependencies: { express: "^4" }, devDependencies: { vitest: "^2" } }),
  );
  await file("packages/worker/src/main.py", lines(80));
  await file("packages/worker/pyproject.toml", "[project]\nname='worker'\n");
  await file("package.json", JSON.stringify({ dependencies: { typescript: "^5", express: "^4" } }));
  await file("pnpm-workspace.yaml", "packages:\n  - packages/*\n");

  // Tests, by both naming conventions.
  await file("packages/api/src/server.test.ts", lines(30));
  await file("packages/worker/tests/test_main.py", lines(20));

  // Everything below must be EXCLUDED.
  await file("node_modules/left-pad/index.js", lines(10_000));
  await file("packages/api/node_modules/inner/index.js", lines(5_000));
  await file("dist/bundle.js", lines(9_000));
  await file("packages/api/dist/server.js", lines(4_000));
  await file("coverage/lcov-report/index.js", lines(2_000));
  await file(".git/hooks/pre-commit", lines(100));
  await file("vendor/thirdparty/lib.go", lines(3_000));
  await file("pnpm-lock.yaml", lines(20_000));
  await file("packages/api/package-lock.json", lines(15_000));
  await file("public/app.min.js", lines(1_000));
  await file("packages/api/src/schema.generated.ts", lines(700));
  await file("packages/api/src/types.d.ts", lines(400));
  await file("README.md", lines(200));
  await file("logo.svg", lines(50));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("local repository extraction", () => {
  it("counts genuine source and nothing else", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    expect(signals.provenance).toBe("connected_repository");
    expect(signals.capturedAt).toBe("2026-08-03");
    // 100 + 50 + 80 + 30 + 20 = 280 lines of genuine source.
    expect(signals.totalLinesOfCode).toBe(280);
    expect(signals.sourceFileCount).toBe(5);
  });

  it("excludes the 74,000 lines of dependency, build and lockfile noise around it", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    // If any exclusion regressed, the total jumps by at least 1,000 lines and
    // the size class moves with it — this is the assertion that protects the
    // forecast from a hundredfold over-count.
    expect(signals.totalLinesOfCode).toBeLessThan(1_000);
    expect(signals.linesOfCodeByLanguage).toEqual({ typescript: 180, python: 100 });
  });

  it("recognises tests by directory and by file name", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    // server.test.ts (name) and tests/test_main.py (both).
    expect(signals.testFileCount).toBe(2);
  });

  it("reads workspace shape and dependency COUNT from manifests", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    expect(signals.packageCount).toBe(3);
    expect(signals.monorepo).toBe(true);
    // express appears in two manifests and is counted once.
    expect(signals.dependencyCount).toBe(3);
    expect(signals.buildSystems).toEqual(["npm", "pnpm", "python"]);
  });

  it("is deterministic: the same tree gives the same numbers", async () => {
    const first = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    const second = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    expect(second).toEqual(first);
  });

  it("carries no path, no identifier and no line of source — by construction", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    // The policy guarantee, tested the only way that means anything: serialise
    // everything the extractor produces and look for the things that must not
    // be in it. There is no field to put them in, and this proves none leaked
    // into a note either.
    const serialised = JSON.stringify(signals);
    expect(serialised).not.toContain(root);
    expect(serialised).not.toContain("server.ts");
    expect(serialised).not.toContain("main.py");
    expect(serialised).not.toContain("express");
    expect(serialised).not.toContain("line 0");
  });

  it("states what it did not read, rather than leaving it to be assumed", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    const notes = (signals.notes ?? []).join(" ");
    expect(notes).toContain("exclude dependency trees");
    expect(notes).toContain("snapshot of size, not of activity");
    // Not implemented, and therefore absent rather than zero.
    expect(signals.changedLinesLast90Days).toBeUndefined();
    expect(signals.changeSurfaceFileCount).toBeUndefined();
  });

  it("returns an empty-but-valid reading for a directory with no source", async () => {
    const empty = await mkdtemp(join(tmpdir(), "cba-repo-empty-"));
    try {
      const signals = await extractRepositorySignals({ rootPath: empty, capturedAt: "2026-08-03" });
      expect(signals.totalLinesOfCode).toBe(0);
      expect(signals.sourceFileCount).toBe(0);
      expect(signals.provenance).toBe("connected_repository");
    } finally {
      await rm(empty, { recursive: true, force: true });
    }
  });

  it("conforms to the extractor interface @cba/core declares", async () => {
    expect(localRepositoryExtractor.id).toBe("local-filesystem");
    const signals = await localRepositoryExtractor.extract({
      rootPath: root,
      capturedAt: "2026-08-03",
    });
    expect(signals.totalLinesOfCode).toBe(280);
  });
});

describe("the fixture extractor", () => {
  it("stamps `fixture` so nothing downstream can mistake it for a real repository", async () => {
    const extractor = fixtureRepositoryExtractor({
      totalLinesOfCode: 1_200_000,
      sourceFileCount: 9_000,
      packageCount: 14,
    });
    const signals = await extractor.extract({ rootPath: "/nowhere", capturedAt: "2026-08-03" });
    expect(signals.provenance).toBe("fixture");
    expect(signals.totalLinesOfCode).toBe(1_200_000);
    // Provenance is what a reader is told, not the numbers — a fixture that
    // looked real would be exactly the kind of synthetic evidence the
    // accuracy standard forbids presenting as measurement.
    expect(extractor.id).toBe("fixture");
  });
});
