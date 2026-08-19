/**
 * E1 REVIEW CORPUS — versioned, append-only, one evidence class per file.
 *
 * The corpus file mirrors the calibration corpus discipline
 * (results/calibration/corpus-v2.json): versioned, immutable once a version
 * is committed (a correction produces the next version), counts stated on
 * the face of the file, deterministic ordering.
 *
 * Structural rules enforced here, not by convention:
 *
 *   - ONE EVIDENCE CLASS PER CORPUS. A measured corpus refuses
 *     synthetic_example rows; a fixture corpus refuses measured_pr rows.
 *     Synthetic data is excluded by filter, never down-weighted.
 *   - DUPLICATES REFUSED. Identity is repositoryId#pr-N; a PR observed
 *     twice is one observation and a second row is a collision, not more
 *     evidence.
 *   - ALL-OR-NOTHING BATCHES. One invalid row refuses the whole ingest.
 *     A corpus that is 96% valid is not a corpus with a footnote; it is a
 *     file whose provenance nobody can state.
 *
 * CSV support: the collection procedure (E1-review-loop.md) has humans
 * filling a spreadsheet; this module parses its RFC-4180-style export.
 * List-valued cells (per-round arrays, reviewer pseudonyms) are
 * semicolon-separated inside the cell.
 */
import { z } from "zod";

import {
  REVIEW_OBSERVATION_SCHEMA_VERSION,
  ReviewObservationSchema,
  reviewObservationId,
  type ReviewObservation,
} from "./review-observation";

export const REVIEW_CORPUS_VERSION = "review-corpus-v1" as const;

export const ReviewCorpusSchema = z
  .object({
    corpusVersion: z.literal(REVIEW_CORPUS_VERSION),
    schemaVersion: z.literal(REVIEW_OBSERVATION_SCHEMA_VERSION),
    /** The single evidence class every row in this file must carry. */
    evidenceClass: z.enum(["measured_pr", "synthetic_example"]),
    immutability: z.string(),
    observationCount: z.number().int().min(0),
    observations: z.array(ReviewObservationSchema),
  })
  .strict()
  .superRefine((corpus, ctx) => {
    if (corpus.observationCount !== corpus.observations.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["observationCount"],
        message: `observationCount says ${corpus.observationCount} but the file holds ${corpus.observations.length} rows`,
      });
    }
    const seen = new Set<string>();
    for (const row of corpus.observations) {
      const id = reviewObservationId(row);
      if (seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["observations"],
          message: `duplicate observation ${id}; one row per PR`,
        });
      }
      seen.add(id);
      if (row.evidenceClass !== corpus.evidenceClass) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["observations"],
          message: `row ${id} carries evidenceClass ${row.evidenceClass} in a ${corpus.evidenceClass} corpus; one class per file`,
        });
      }
    }
  });

export type ReviewCorpus = z.infer<typeof ReviewCorpusSchema>;

export function emptyReviewCorpus(evidenceClass: ReviewCorpus["evidenceClass"]): ReviewCorpus {
  return {
    corpusVersion: REVIEW_CORPUS_VERSION,
    schemaVersion: REVIEW_OBSERVATION_SCHEMA_VERSION,
    evidenceClass,
    immutability:
      "corpus files are IMMUTABLE once committed; a correction produces the next version. Rows are appended by scripts/review-corpus-ingest.ts only.",
    observationCount: 0,
    observations: [],
  };
}

export interface AppendResult {
  corpus: ReviewCorpus;
  appended: string[];
  /** observation ids refused because the corpus already holds them (or the batch repeats them). */
  duplicates: string[];
  /** observation ids refused because their evidence class does not match the corpus's. */
  classRefusals: string[];
}

/**
 * Pure append. Returns a NEW corpus object; the caller decides whether the
 * result may be written (the CLI refuses to write when duplicates or class
 * refusals exist, unless duplicates were explicitly waived).
 */
export function appendToReviewCorpus(
  corpus: ReviewCorpus,
  rows: ReviewObservation[],
): AppendResult {
  const existing = new Set(corpus.observations.map(reviewObservationId));
  const appendedRows: ReviewObservation[] = [];
  const appended: string[] = [];
  const duplicates: string[] = [];
  const classRefusals: string[] = [];

  for (const row of rows) {
    const id = reviewObservationId(row);
    if (row.evidenceClass !== corpus.evidenceClass) {
      classRefusals.push(id);
      continue;
    }
    if (existing.has(id)) {
      duplicates.push(id);
      continue;
    }
    existing.add(id);
    appendedRows.push(row);
    appended.push(id);
  }

  const observations = [...corpus.observations, ...appendedRows].sort((a, b) => {
    const ai = reviewObservationId(a);
    const bi = reviewObservationId(b);
    return ai < bi ? -1 : ai > bi ? 1 : 0;
  });

  return {
    corpus: { ...corpus, observations, observationCount: observations.length },
    appended,
    duplicates,
    classRefusals,
  };
}

// ---------------------------------------------------------------------------
// CSV parsing (RFC-4180 subset: quoted fields, embedded commas/newlines)
// ---------------------------------------------------------------------------

/** Fields whose CSV cell is a semicolon-separated list. */
const LIST_FIELDS = new Set([
  "reviewerPseudonyms",
  "reviewServiceMinutesByRound",
  "queueWaitHoursByRound",
]);

/** Fields parsed as numbers when non-empty. */
const NUMBER_FIELDS = new Set([
  "prNumber",
  "declaredEffortHours",
  "reviewRounds",
  "reworkFraction",
  "integrationConflicts",
  "filesChanged",
  "linesAdded",
  "linesDeleted",
  "calendarSpanDays",
]);

/** Fields where an empty cell means null (nullable in the schema). */
const NULLABLE_FIELDS = new Set(["declaredEffortHours", "reworkFraction"]);

const NUMBER_LIST_FIELDS = new Set(["reviewServiceMinutesByRound", "queueWaitHoursByRound"]);

export function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ",") {
      row.push(cell);
      cell = "";
      i += 1;
      continue;
    }
    if (ch === "\r" && text[i + 1] === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += 2;
      continue;
    }
    if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += 1;
      continue;
    }
    cell += ch;
    i += 1;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // Drop fully-empty trailing rows (a final newline is not an empty record).
  return rows.filter((cells) => cells.some((value) => value.trim().length > 0));
}

export interface CsvParseIssue {
  line: number;
  message: string;
}

export interface CsvParseResult {
  rows: ReviewObservation[];
  issues: CsvParseIssue[];
}

/**
 * Parse a CSV export into validated observations.
 *
 * `capturedAtFallback` fills the capturedAt column when a row leaves it
 * empty — it is an ARGUMENT, not a clock read, so re-running the ingest with
 * the same inputs produces the same bytes.
 */
export function parseReviewObservationCsv(
  text: string,
  capturedAtFallback: string,
): CsvParseResult {
  const table = splitCsv(text);
  const issues: CsvParseIssue[] = [];
  const rows: ReviewObservation[] = [];
  if (table.length === 0) {
    return { rows, issues: [{ line: 1, message: "the file contains no rows" }] };
  }
  const header = table[0].map((cell) => cell.trim());
  for (let r = 1; r < table.length; r += 1) {
    const line = r + 1;
    const cells = table[r];
    if (cells.length !== header.length) {
      issues.push({
        line,
        message: `row has ${cells.length} cells but the header has ${header.length}`,
      });
      continue;
    }
    const raw: Record<string, unknown> = {};
    for (let c = 0; c < header.length; c += 1) {
      const field = header[c];
      const cell = cells[c].trim();
      if (cell === "") {
        if (NULLABLE_FIELDS.has(field)) raw[field] = null;
        // otherwise omitted: optional fields stay absent, required fields fail validation loudly
        continue;
      }
      if (LIST_FIELDS.has(field)) {
        const parts = cell.split(";").map((part) => part.trim()).filter((part) => part !== "");
        raw[field] = NUMBER_LIST_FIELDS.has(field) ? parts.map(Number) : parts;
        continue;
      }
      if (NUMBER_FIELDS.has(field)) {
        raw[field] = Number(cell);
        continue;
      }
      raw[field] = cell;
    }
    if (raw.schemaVersion === undefined) raw.schemaVersion = REVIEW_OBSERVATION_SCHEMA_VERSION;
    if (raw.capturedAt === undefined) raw.capturedAt = capturedAtFallback;
    const parsed = ReviewObservationSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push({ line, message: `${issue.path.join(".") || "(row)"}: ${issue.message}` });
      }
      continue;
    }
    rows.push(parsed.data);
  }
  return { rows, issues };
}

/**
 * Parse a JSON input: either an array of rows or `{ observations: [...] }`.
 */
export function parseReviewObservationJson(
  text: string,
  capturedAtFallback: string,
): CsvParseResult {
  const issues: CsvParseIssue[] = [];
  const rows: ReviewObservation[] = [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { rows, issues: [{ line: 1, message: `not JSON: ${(error as Error).message}` }] };
  }
  const list = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && Array.isArray((data as { observations?: unknown }).observations)
      ? ((data as { observations: unknown[] }).observations)
      : null;
  if (list === null) {
    return {
      rows,
      issues: [{ line: 1, message: "expected an array of rows or { observations: [...] }" }],
    };
  }
  list.forEach((item, index) => {
    const candidate =
      typeof item === "object" && item !== null
        ? {
            schemaVersion: REVIEW_OBSERVATION_SCHEMA_VERSION,
            capturedAt: capturedAtFallback,
            ...(item as Record<string, unknown>),
          }
        : item;
    const parsed = ReviewObservationSchema.safeParse(candidate);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push({
          line: index,
          message: `observations[${index}].${issue.path.join(".") || "(row)"}: ${issue.message}`,
        });
      }
      return;
    }
    rows.push(parsed.data);
  });
  return { rows, issues };
}
