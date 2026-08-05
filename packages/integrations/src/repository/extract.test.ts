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

import {
  extractRepositorySignals,
  fixtureRepositoryExtractor,
  globToRegExp,
  localRepositoryExtractor,
} from "./extract";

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
    // Still not implemented, and therefore absent rather than zero.
    expect(signals.changedLinesLast90Days).toBeUndefined();
    // Nobody asked for a change surface, so there is none — the pre-existing
    // behaviour for every caller that does not opt in.
    expect(signals.changeSurfaceFileCount).toBeUndefined();
    expect(notes).toContain("change surface of the planned work was not requested");
  });

  it("reports no deployment marker as NOT KNOWN rather than as zero services", async () => {
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    expect(signals.deployableServiceCount).toBeUndefined();
    expect((signals.notes ?? []).join(" ")).toContain("not known rather than zero");
  });

  it("reports an unnameable package graph as NOT KNOWN rather than as depth zero", async () => {
    // None of this tree's manifests declare a `name`, so there is no graph to
    // measure — and an unmeasurable depth must not arrive as a number.
    const signals = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    expect(signals.dependencyDepth).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// The change surface of a planned task
// ---------------------------------------------------------------------------

describe("expected change surface", () => {
  const surface = (includeGlobs: string[], excludeGlobs?: string[]) =>
    extractRepositorySignals({
      rootPath: root,
      capturedAt: "2026-08-03",
      changeSurface: { includeGlobs, excludeGlobs },
    });

  it("counts the files a task is expected to touch, and only those", async () => {
    // packages/api/src holds server.ts, routes.ts, server.test.ts — plus
    // schema.generated.ts and types.d.ts, which the exclusion policy drops.
    const signals = await surface(["packages/api/src/**"]);
    expect(signals.changeSurfaceFileCount).toBe(3);
  });

  it("honours exclude globs", async () => {
    const signals = await surface(["packages/api/src/**"], ["**/*.test.ts"]);
    expect(signals.changeSurfaceFileCount).toBe(2);
  });

  it("takes a WIDER extension policy than the source counts", async () => {
    // README.md is not source and is not in linesOfCodeByLanguage, but a
    // documentation task genuinely touches it — a change surface that dropped
    // everything the language table does not know would under-count the one
    // signal capable of bounding TOTAL consumption.
    const signals = await surface(["**/*.md"]);
    expect(signals.changeSurfaceFileCount).toBe(1);
    expect(signals.linesOfCodeByLanguage).toEqual({ typescript: 180, python: 100 });
  });

  it("keeps the SAME exclusion policy: no vendored, built, minified or generated file", async () => {
    // Every .js in this tree is inside node_modules, dist, coverage, or is a
    // minified bundle. If any exclusion regressed for the change surface, this
    // is 1,000+ instead of 0.
    const signals = await surface(["**/*.js"]);
    expect(signals.changeSurfaceFileCount).toBe(0);
  });

  it("still carries no path, even though paths were the input", async () => {
    const signals = await surface(["packages/api/src/**"], ["**/*.test.ts"]);
    const serialised = JSON.stringify(signals);
    expect(serialised).not.toContain("packages/api/src");
    expect(serialised).not.toContain("server.ts");
    expect(serialised).not.toContain("*");
  });

  it("is deterministic and additive: the other counts do not move", async () => {
    const without = await extractRepositorySignals({ rootPath: root, capturedAt: "2026-08-03" });
    const with_ = await surface(["packages/api/src/**"]);
    expect(with_.totalLinesOfCode).toBe(without.totalLinesOfCode);
    expect(with_.sourceFileCount).toBe(without.sourceFileCount);
    expect(with_.dependencyCount).toBe(without.dependencyCount);
    expect((await surface(["packages/api/src/**"])).changeSurfaceFileCount).toBe(
      with_.changeSurfaceFileCount,
    );
  });

  it("compiles the glob grammar it documents", () => {
    expect(globToRegExp("src/**").test("src/a/b.ts")).toBe(true);
    expect(globToRegExp("src/**").test("srcx/a.ts")).toBe(false);
    expect(globToRegExp("**/*.sql").test("db/migrations/001.sql")).toBe(true);
    expect(globToRegExp("**/*.sql").test("001.sql")).toBe(true);
    // `*` does not cross a directory boundary; `**` does.
    expect(globToRegExp("src/*.ts").test("src/a/b.ts")).toBe(false);
    expect(globToRegExp("packages/*/src/**").test("packages/api/src/a.ts")).toBe(true);
    expect(globToRegExp("packages/*/src/**").test("packages/a/b/src/x.ts")).toBe(false);
    // A trailing slash means "this directory and everything under it".
    expect(globToRegExp("apps/web/").test("apps/web/page.tsx")).toBe(true);
    // Regex metacharacters in a path are literal, not operators.
    expect(globToRegExp("a.b/*.ts").test("axb/c.ts")).toBe(false);
    expect(globToRegExp("a.b/*.ts").test("a.b/c.ts")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Deployable services and internal package depth
// ---------------------------------------------------------------------------

describe("multi-service and workspace shape", () => {
  let services: string;

  beforeAll(async () => {
    services = await mkdtemp(join(tmpdir(), "cba-repo-services-"));
    const write = async (relative: string, content: string) => {
      const full = join(services, relative);
      await mkdir(join(full, ".."), { recursive: true });
      await writeFile(full, content, "utf8");
    };

    // Three deployable services; the gateway carries two markers and is still
    // one service. `shared` is a library: no marker, not a service.
    await write("services/api/Dockerfile", "FROM node:20\n");
    await write("services/api/package.json", JSON.stringify({ name: "@acme/api", dependencies: { "@acme/shared": "workspace:*", express: "^4" } }));
    await write("services/api/src/index.ts", lines(40));

    await write("services/gateway/Dockerfile", "FROM node:20\n");
    await write("services/gateway/Chart.yaml", "name: gateway\n");
    await write("services/gateway/package.json", JSON.stringify({ name: "@acme/gateway", dependencies: { "@acme/api": "workspace:*" } }));
    await write("services/gateway/src/index.ts", lines(30));

    await write("services/worker/Procfile", "worker: node index.js\n");
    await write("services/worker/package.json", JSON.stringify({ name: "@acme/worker", dependencies: { "@acme/shared": "workspace:*" } }));

    await write("packages/shared/package.json", JSON.stringify({ name: "@acme/shared", dependencies: { zod: "^3" } }));
    await write("packages/shared/src/index.ts", lines(25));

    // Markers inside excluded directories must not create phantom services.
    await write("node_modules/some-dep/Dockerfile", "FROM scratch\n");
    await write("dist/Dockerfile", "FROM scratch\n");
  });

  afterAll(async () => {
    await rm(services, { recursive: true, force: true });
  });

  it("counts a directory with a deployment marker once, however many markers it has", async () => {
    const signals = await extractRepositorySignals({
      rootPath: services,
      capturedAt: "2026-08-03",
    });
    // api, gateway (two markers, one service), worker. `shared` is a library.
    expect(signals.deployableServiceCount).toBe(3);
  });

  it("does not invent services out of vendored or built content", async () => {
    const signals = await extractRepositorySignals({
      rootPath: services,
      capturedAt: "2026-08-03",
    });
    // node_modules/some-dep and dist both carry a Dockerfile; neither counts.
    expect(signals.deployableServiceCount).toBe(3);
  });

  it("measures the longest internal package-to-package chain", async () => {
    const signals = await extractRepositorySignals({
      rootPath: services,
      capturedAt: "2026-08-03",
    });
    // gateway -> api -> shared is three packages deep. `zod` and `express` are
    // external and are not part of the chain.
    expect(signals.dependencyDepth).toBe(3);
    expect(signals.packageCount).toBe(4);
    expect(signals.monorepo).toBe(true);
  });

  it("surfaces no package NAME, only the depth", async () => {
    const signals = await extractRepositorySignals({
      rootPath: services,
      capturedAt: "2026-08-03",
    });
    const serialised = JSON.stringify(signals);
    for (const name of ["@acme/api", "@acme/gateway", "@acme/worker", "@acme/shared", "zod", "express"]) {
      expect(serialised, `${name} must not survive`).not.toContain(name);
    }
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

describe("build-output directory families", () => {
  it("excludes .next-* variants, not just .next", async () => {
    // Found by scanning this repository two ways: a working-tree scan counted
    // .next-build bundles as source, so the measured size varied with which
    // build harnesses had run that week. Exact-name matching cannot cover a
    // family that grows.
    const tree = await mkdtemp(join(tmpdir(), "cba-repo-nextfam-"));
    try {
      const write = async (relative: string, content: string) => {
        const full = join(tree, relative);
        await mkdir(join(full, ".."), { recursive: true });
        await writeFile(full, content, "utf8");
      };
      await write("src/app.ts", lines(40));
      for (const dir of [".next", ".next-build", ".next-verify", ".next-e2e-fixture", ".next-measure"]) {
        await write(`${dir}/static/chunk.js`, lines(5_000));
      }
      const signals = await extractRepositorySignals({ rootPath: tree, capturedAt: "2026-08-04" });
      expect(signals.totalLinesOfCode).toBe(40);
      expect(signals.sourceFileCount).toBe(1);
    } finally {
      await rm(tree, { recursive: true, force: true });
    }
  });
});
