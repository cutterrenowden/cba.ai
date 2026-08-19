/**
 * E1 REVIEW-CORPUS INGEST — validate a batch of PR/review observations and
 * append them to the versioned review corpus. FREE: no network, no model,
 * no clock (capturedAt is an argument).
 *
 * ===========================================================================
 * USAGE
 * ===========================================================================
 *
 *   pnpm --filter @cba/evals exec tsx scripts/review-corpus-ingest.ts \
 *     --input=path/to/observations.csv \
 *     --captured-at=2026-08-20T00:00:00Z \
 *     [--corpus=results/calibration/review-corpus-v1.json] \
 *     [--skip-duplicates] [--dry-run] [--synthetic-fixture]
 *
 *   --input             .csv or .json batch (schema: review-observation.ts;
 *                       CSV column names = field names; list cells use ';').
 *   --captured-at       ISO timestamp stamped on rows that lack one. An
 *                       argument, not a clock read: same inputs, same bytes.
 *   --corpus            target corpus file. Created (empty) if absent.
 *                       Default: results/calibration/review-corpus-v1.json.
 *   --skip-duplicates   duplicates are listed and skipped instead of
 *                       refusing the batch (for idempotent re-ingest).
 *   --dry-run           validate and report; write nothing.
 *   --synthetic-fixture the target is a synthetic fixture corpus (accepts
 *                       ONLY synthetic_example rows; the path must contain
 *                       "synthetic" so a fixture can never shadow the real
 *                       corpus by accident).
 *
 * ===========================================================================
 * REFUSALS (exit 1, nothing written)
 * ===========================================================================
 *
 *   - any row failing schema validation (all-or-nothing: a batch with one
 *     invalid row is refused whole, with every issue listed);
 *   - any duplicate PR (unless --skip-duplicates);
 *   - any evidence-class mismatch: synthetic rows never enter a measured
 *     corpus, measured rows never enter a fixture corpus — by refusal, not
 *     by weighting;
 *   - a corpus file that does not validate against ReviewCorpusSchema
 *     (a corrupted corpus is repaired by a human producing the next
 *     version, never silently rewritten by this tool).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  ReviewCorpusSchema,
  appendToReviewCorpus,
  emptyReviewCorpus,
  parseReviewObservationCsv,
  parseReviewObservationJson,
  type ReviewCorpus,
} from "../src/calibration/prototype/review-corpus";

const HERE = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(HERE, "..");
const DEFAULT_CORPUS = join(PACKAGE_ROOT, "results", "calibration", "review-corpus-v1.json");

function argValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit?.slice(prefix.length);
}

function argFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function fail(message: string): never {
  console.error(`REFUSED: ${message}`);
  process.exit(1);
}

const inputPath = argValue("input") ?? fail("--input=<file.csv|file.json> is required");
const capturedAt = argValue("captured-at") ?? fail(
  "--captured-at=<ISO8601> is required; this tool reads no clock, so the capture time must be stated",
);
if (Number.isNaN(Date.parse(capturedAt))) fail(`--captured-at is not a parseable timestamp: ${capturedAt}`);
const corpusPath = resolve(PACKAGE_ROOT, argValue("corpus") ?? DEFAULT_CORPUS);
const skipDuplicates = argFlag("skip-duplicates");
const dryRun = argFlag("dry-run");
const syntheticFixture = argFlag("synthetic-fixture");

if (syntheticFixture && !/synthetic/i.test(corpusPath)) {
  fail(
    `--synthetic-fixture requires a corpus path containing "synthetic" (got ${corpusPath}); a fixture must be unmistakable on the filesystem`,
  );
}
if (!syntheticFixture && /synthetic/i.test(corpusPath)) {
  fail(
    `corpus path ${corpusPath} looks like a synthetic fixture but --synthetic-fixture was not passed; state what you are writing`,
  );
}

if (!existsSync(inputPath)) fail(`input file not found: ${inputPath}`);
const inputText = readFileSync(inputPath, "utf8");
const parsedBatch = inputPath.toLowerCase().endsWith(".csv")
  ? parseReviewObservationCsv(inputText, capturedAt)
  : parseReviewObservationJson(inputText, capturedAt);

if (parsedBatch.issues.length > 0) {
  console.error(`${parsedBatch.issues.length} validation issue(s); the batch is refused whole:`);
  for (const issue of parsedBatch.issues) {
    console.error(`  line/index ${issue.line}: ${issue.message}`);
  }
  process.exit(1);
}
if (parsedBatch.rows.length === 0) fail("the input contains no observation rows");

let corpus: ReviewCorpus;
if (existsSync(corpusPath)) {
  const loaded = ReviewCorpusSchema.safeParse(JSON.parse(readFileSync(corpusPath, "utf8")));
  if (!loaded.success) {
    fail(
      `existing corpus at ${corpusPath} does not validate; repair it as a NEW corpus version, never in place. First issue: ${loaded.error.issues[0]?.message}`,
    );
  }
  corpus = loaded.data;
} else {
  corpus = emptyReviewCorpus(syntheticFixture ? "synthetic_example" : "measured_pr");
  console.log(`corpus ${corpusPath} does not exist; a fresh ${corpus.evidenceClass} corpus will be created`);
}

const result = appendToReviewCorpus(corpus, parsedBatch.rows);

if (result.classRefusals.length > 0) {
  console.error(
    `${result.classRefusals.length} row(s) carry the wrong evidence class for this ${corpus.evidenceClass} corpus:`,
  );
  for (const id of result.classRefusals) console.error(`  ${id}`);
  console.error("synthetic and measured rows never share a file; the batch is refused whole.");
  process.exit(1);
}
if (result.duplicates.length > 0 && !skipDuplicates) {
  console.error(`${result.duplicates.length} duplicate observation(s) — one row per PR:`);
  for (const id of result.duplicates) console.error(`  ${id}`);
  console.error("pass --skip-duplicates to ingest the remainder and skip these.");
  process.exit(1);
}

console.log(`input rows:   ${parsedBatch.rows.length}`);
console.log(`appended:     ${result.appended.length}${result.appended.length > 0 ? ` (${result.appended.join(", ")})` : ""}`);
if (result.duplicates.length > 0) {
  console.log(`skipped dup:  ${result.duplicates.length} (${result.duplicates.join(", ")})`);
}
console.log(`corpus size:  ${result.corpus.observationCount} (${corpus.evidenceClass})`);

if (dryRun) {
  console.log("dry run: nothing written.");
  process.exit(0);
}
if (result.appended.length === 0) {
  console.log("nothing new to append; corpus left untouched.");
  process.exit(0);
}

const finalCheck = ReviewCorpusSchema.safeParse(result.corpus);
if (!finalCheck.success) {
  fail(`post-append corpus failed validation (bug): ${finalCheck.error.issues[0]?.message}`);
}
mkdirSync(dirname(corpusPath), { recursive: true });
writeFileSync(corpusPath, `${JSON.stringify(result.corpus, null, 2)}\n`, "utf8");
console.log(`written: ${corpusPath}`);
