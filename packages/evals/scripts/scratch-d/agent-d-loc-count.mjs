// Agent D scratch: consistent LOC counter for third-repo candidates.
// Counts source lines in code files, excluding vendored/generated trees —
// the same spirit as the repo-signals extractor. Calibrated against the
// express checkout, whose corpus value is 21,478.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, basename } from "node:path";

const CODE_EXT = new Set([
  ".js", ".mjs", ".cjs", ".jsx", ".ts", ".mts", ".cts", ".tsx", ".vue",
]);
const EXCLUDE_DIRS = new Set([
  "node_modules", ".git", "dist", "build", "coverage", "esm", "out",
  ".nyc_output", "vendor", "third_party", ".benchmark-checkouts",
]);
// Generated/minified heuristics: skip lockfiles and .min.js
const EXCLUDE_FILE = (name) => name.endsWith(".min.js") || name.endsWith(".d.ts.map");

function walk(dir, acc) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.isDirectory()) {
      if (EXCLUDE_DIRS.has(e.name) || e.name.startsWith(".")) continue;
      walk(join(dir, e.name), acc);
    } else if (e.isFile()) {
      const ext = extname(e.name);
      if (!CODE_EXT.has(ext) || EXCLUDE_FILE(e.name)) continue;
      try {
        const text = readFileSync(join(dir, e.name), "utf8");
        const lines = text.split("\n").length;
        acc.files += 1;
        acc.lines += lines;
        if (/(^|[\\/])(test|tests|__tests__|spec)([\\/]|$)/.test(join(dir, e.name)) || /\.(test|spec)\./.test(e.name)) {
          acc.testFiles += 1;
          acc.testLines += lines;
        }
      } catch {
        /* unreadable: skip */
      }
    }
  }
}

for (const root of process.argv.slice(2)) {
  const acc = { files: 0, lines: 0, testFiles: 0, testLines: 0 };
  walk(root, acc);
  const label = basename(root);
  console.log(
    `${label.padEnd(16)} files=${String(acc.files).padStart(5)} lines=${String(acc.lines).padStart(9)} testFiles=${String(acc.testFiles).padStart(5)} testLines=${String(acc.testLines).padStart(8)} nonTestLines=${String(acc.lines - acc.testLines).padStart(9)}`,
  );
}
