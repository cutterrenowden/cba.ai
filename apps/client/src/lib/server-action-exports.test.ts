/**
 * Next.js treats a module with a top-level `"use server"` directive as a
 * Server Action module: every runtime export must be an async function.
 * Exporting a plain object (for example an idle `useActionState` value) fails
 * at request time with:
 *
 *   A "use server" file can only export async functions, found object.
 *
 * Types are erased and are allowed. This scan would have caught the analysis
 * detail action module shipping `initialReviewActionState` and friends.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = join(__dirname, "..");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
      continue;
    }
    if (full.endsWith(".ts") || full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

/** Strip block and line comments so commented examples do not trip the scan. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function isUseServerModule(source: string): boolean {
  // Match a file-level directive at the top of the module (after optional
  // shebang / comments already stripped). Inline `"use server"` inside a
  // function marks individual actions and is out of scope for this check.
  return /^\s*["']use server["']\s*;/.test(source);
}

/**
 * Returns value-export names that Next.js would reject. Allows:
 * - `export async function name`
 * - `export type` / `export interface` (erased)
 * - `export type { ... }`
 */
function invalidRuntimeExports(source: string): string[] {
  const invalid: string[] = [];

  for (const match of source.matchAll(
    /^export\s+(?:const|let|var)\s+([A-Za-z0-9_$]+)/gm,
  )) {
    invalid.push(match[1]!);
  }

  // Sync function exports are also rejected; only `async function` is valid.
  for (const match of source.matchAll(
    /^export\s+function\s+([A-Za-z0-9_$]+)/gm,
  )) {
    invalid.push(match[1]!);
  }

  // `export { name }` / `export { name as other }` re-exports of values.
  // Type-only re-exports use `export type { ... }` and are skipped above.
  for (const match of source.matchAll(/^export\s*\{([^}]+)\}/gm)) {
    const body = match[1]!;
    for (const part of body.split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim();
      if (name) invalid.push(name);
    }
  }

  return invalid;
}

describe("server action module exports", () => {
  const modules = walk(SRC_ROOT)
    .map((file) => ({ file, source: stripComments(readFileSync(file, "utf8")) }))
    .filter(({ source }) => isUseServerModule(source));

  it("finds at least the known action modules", () => {
    const rel = modules.map(({ file }) => relative(SRC_ROOT, file).replaceAll("\\", "/"));
    expect(rel).toEqual(
      expect.arrayContaining([
        "app/planning/analyses/[id]/actions.ts",
        "app/planning/analyses/new/actions.ts",
        "app/planning/context/actions.ts",
      ]),
    );
  });

  it("exports only async functions from every module-level \"use server\" file", () => {
    const failures: string[] = [];
    for (const { file, source } of modules) {
      const bad = invalidRuntimeExports(source);
      if (bad.length > 0) {
        failures.push(
          `${relative(SRC_ROOT, file).replaceAll("\\", "/")}: ${bad.join(", ")}`,
        );
      }
    }
    expect(failures).toEqual([]);
  });
});
