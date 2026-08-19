/**
 * E1 REVIEW-LOOP OBSERVATION — one row per terminal (merged or closed) PR.
 *
 * ===========================================================================
 * WHY THIS SCHEMA EXISTS
 * ===========================================================================
 *
 * The calibration phase's consolidated verdict (2026-08-15, §9/§12) refuses
 * calendar and total-delivery-cost outputs while the program's binding
 * constraint — review service time per item — carries provenance PRIOR
 * (the G8 prior-provenance gate). This file is the measurement contract that
 * flips that link to MEASURED: E1 collects ~30 real PR/review observations,
 * and every one of them is an instance of this schema.
 *
 * The row is a REVIEW-LOOP observation, not a token observation. It measures
 * the quantities the benchmark corpus structurally cannot contain (the
 * harness has no reviewers): review rounds q, review service time per round,
 * queue wait, rework fraction f, integration conflicts, and calendar span.
 *
 * ===========================================================================
 * AUTOMATIC vs HUMAN-ENTRY, MARKED PER FIELD
 * ===========================================================================
 *
 * Every field carries an explicit provenance in REVIEW_FIELD_PROVENANCE:
 *
 *   AUTOMATIC    derivable from git / the PR API with no human judgement
 *                (gh api, commit metadata, review events). A collector
 *                script can fill these; a human only spot-checks.
 *   HUMAN_ENTRY  requires a human's knowledge (actual attention minutes,
 *                size class, authorship confirmation). These are the fields
 *                the collection procedure must budget human time for.
 *   DERIVED      computed from other fields of the same row; validated for
 *                consistency here so the corpus cannot carry a span that
 *                contradicts its own timestamps.
 *
 * A test asserts the provenance map covers exactly the schema's keys, so a
 * field cannot be added without deciding — and stating — who produces it.
 *
 * ===========================================================================
 * SYNTHETIC IS A CLASS, NOT A FLAVOUR
 * ===========================================================================
 *
 * `evidenceClass` is required on every row, and a corpus file carries ONE
 * evidence class: the ingest tool refuses synthetic rows into a measured
 * corpus and measured rows into a fixture corpus (see review-corpus.ts).
 * This mirrors the calibration dataset's rule that synthetic is excluded by
 * filter, not down-weighted: a weight is a number somebody can change, a
 * refusal is not.
 *
 * Pseudonymity: reviewer identities never enter the repository. Reviewers
 * appear as `rev-<token>` pseudonyms; the pseudonym→person mapping lives
 * outside the repo (collection procedure, E1-review-loop.md §5).
 */
import { z } from "zod";

export const REVIEW_OBSERVATION_SCHEMA_VERSION = "review-observation/1" as const;

const isoDateTime = z.string().datetime({ offset: true });

/** `rev-` prefix + short lowercase token. The mapping to a person stays out of the repo. */
export const REVIEWER_PSEUDONYM_PATTERN = /^rev-[a-z0-9]{2,16}$/;

export const ITEM_SIZE_CLASSES = ["xs", "small", "medium", "large"] as const;
export const ITEM_CLASSES = [
  "feature",
  "bug_fix",
  "test_expansion",
  "refactor",
  "docs",
  "infra",
  "integration",
  "other",
] as const;
export const AUTHORSHIP_CLASSES = ["ai_authored", "human_authored", "mixed"] as const;
export const REVIEW_EVIDENCE_CLASSES = ["measured_pr", "synthetic_example"] as const;
export const REWORK_FRACTION_BASES = [
  "token_telemetry",
  "commit_diff_share",
  "human_estimate",
  "unavailable",
] as const;
export const PR_OUTCOMES = ["merged", "closed_unmerged"] as const;
export const VERIFICATION_METHODS = ["gh-api", "manual-review", "unverified"] as const;

/**
 * Base object shape, WITHOUT cross-field refinements — exported so tests can
 * enumerate `.shape` keys against the provenance map. Use
 * `ReviewObservationSchema` for actual validation.
 */
export const ReviewObservationBaseSchema = z
  .object({
    /** Pins the row to this contract. Bump the literal to change the shape. */
    schemaVersion: z.literal(REVIEW_OBSERVATION_SCHEMA_VERSION),
    /** measured_pr = a real PR. synthetic_example = authored to exercise tooling; never evidence. */
    evidenceClass: z.enum(REVIEW_EVIDENCE_CLASSES),
    /**
     * ANTI-FABRICATION FIELD. What the AUTOMATIC fields of this row were
     * checked against before ingest: "gh-api" (collector re-derived them from
     * the PR API), "manual-review" (a second human compared the row to the
     * PR page), or "unverified". An internally-consistent row is cheap to
     * fabricate; a measured-class row must therefore state its verification,
     * and "unverified" is QUARANTINED out of the measured class entirely
     * (refined below) — it can exist only as a synthetic example.
     */
    verifiedAgainst: z.enum(VERIFICATION_METHODS),

    // -- identity -----------------------------------------------------------
    /** Repository slug, e.g. "cba-ai-layer1". AUTOMATIC. */
    repositoryId: z.string().min(1).max(200),
    /** PR number within the repository. AUTOMATIC. */
    prNumber: z.number().int().positive(),
    /** Optional URL for auditability. AUTOMATIC. */
    prUrl: z.string().url().optional(),

    // -- item characterisation ---------------------------------------------
    /** Declared size class of the underlying work item. HUMAN-ENTRY (G1 caveat: declared, unverifiable at plan time). */
    itemSizeClass: z.enum(ITEM_SIZE_CLASSES),
    /** Declared human-equivalent effort, hours. Null when nobody sized it. HUMAN-ENTRY. */
    declaredEffortHours: z.number().positive().max(200).nullable(),
    /** One task-type label, same vocabulary family as the benchmark corpus. HUMAN-ENTRY. */
    itemClass: z.enum(ITEM_CLASSES),
    /** Who authored the change. Auto-suggested from Co-Authored-By trailers; a human confirms. HUMAN-ENTRY. */
    authorship: z.enum(AUTHORSHIP_CLASSES),

    // -- review loop (the E1 payload) --------------------------------------
    /** Pseudonymous reviewers, `rev-*`. At least one. HUMAN-ENTRY (mapping outside repo). */
    reviewerPseudonyms: z.array(z.string().regex(REVIEWER_PSEUDONYM_PATTERN)).min(1).max(8),
    /** Number of review rounds (q). A round = one reviewer pass requesting or granting. AUTOMATIC. */
    reviewRounds: z.number().int().min(1).max(50),
    /**
     * ACTUAL reviewer attention minutes per round, length === reviewRounds.
     * The single field E1 exists for. HUMAN-ENTRY: wall time between PR
     * events is automatic but attention time is not, and conflating them
     * would re-derive the calendar from the calendar.
     */
    reviewServiceMinutesByRound: z.array(z.number().min(0).max(2400)),
    /** Hours from review-request (or push) to first reviewer response, per round. AUTOMATIC. */
    queueWaitHoursByRound: z.array(z.number().min(0).max(24 * 90)),
    /**
     * Fraction of the item's implementation effort spent AFTER first review
     * feedback (f). Null iff basis is "unavailable". DERIVED when token
     * telemetry or commit diffs support it; HUMAN-ENTRY estimate otherwise.
     */
    reworkFraction: z.number().min(0).max(1).nullable(),
    /** How reworkFraction was obtained. Provenance of a derived number is part of the number. */
    reworkFractionBasis: z.enum(REWORK_FRACTION_BASES),

    // -- integration --------------------------------------------------------
    /** Merge conflicts / forced rebases encountered before merge. AUTOMATIC. */
    integrationConflicts: z.number().int().min(0).max(100),

    // -- change size actuals -------------------------------------------------
    /** AUTOMATIC, from the PR diff stat. */
    filesChanged: z.number().int().min(0),
    linesAdded: z.number().int().min(0),
    linesDeleted: z.number().int().min(0),

    // -- calendar ------------------------------------------------------------
    /** PR opened timestamp, ISO 8601 with offset. AUTOMATIC. */
    openedAt: isoDateTime,
    /** Terminal timestamp (merge or close). Terminal-only corpus: open PRs are not observations yet. AUTOMATIC. */
    closedAt: isoDateTime,
    /** merged | closed_unmerged. Abandonment is data — the failure branch the corpus lacks. AUTOMATIC. */
    outcome: z.enum(PR_OUTCOMES),
    /** Calendar span in days, closedAt − openedAt. DERIVED; consistency-checked below. */
    calendarSpanDays: z.number().min(0),

    // -- bookkeeping ---------------------------------------------------------
    /** Free-text context. Never names a person. HUMAN-ENTRY. */
    notes: z.string().max(2000).optional(),
    /** Pseudonym of whoever performed the human entry. HUMAN-ENTRY. */
    enteredBy: z.string().regex(REVIEWER_PSEUDONYM_PATTERN).optional(),
    /** When the row was ingested. Supplied as an argument — nothing here reads a clock. AUTOMATIC. */
    capturedAt: isoDateTime,
  })
  .strict();

export const ReviewObservationSchema = ReviewObservationBaseSchema.superRefine(
  (row, ctx) => {
    if (row.reviewServiceMinutesByRound.length !== row.reviewRounds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reviewServiceMinutesByRound"],
        message: `reviewServiceMinutesByRound has ${row.reviewServiceMinutesByRound.length} entries but reviewRounds is ${row.reviewRounds}; one number per round, no more, no fewer`,
      });
    }
    if (row.queueWaitHoursByRound.length !== row.reviewRounds) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["queueWaitHoursByRound"],
        message: `queueWaitHoursByRound has ${row.queueWaitHoursByRound.length} entries but reviewRounds is ${row.reviewRounds}`,
      });
    }
    const opened = Date.parse(row.openedAt);
    const closed = Date.parse(row.closedAt);
    if (Number.isFinite(opened) && Number.isFinite(closed)) {
      if (closed < opened) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["closedAt"],
          message: "closedAt precedes openedAt; a PR cannot terminate before it opens",
        });
      } else {
        const spanDays = (closed - opened) / 86_400_000;
        if (Math.abs(spanDays - row.calendarSpanDays) > 0.1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["calendarSpanDays"],
            message: `calendarSpanDays ${row.calendarSpanDays} disagrees with closedAt − openedAt = ${spanDays.toFixed(3)} days (tolerance 0.1); the derived field must not contradict its sources`,
          });
        }
      }
    }
    // MEASURED-CLASS OBLIGATIONS — the fabrication hole named by E's code
    // review: prUrl/enteredBy optional plus no cross-check meant an
    // internally-consistent fake row could ingest as measured. A measured
    // row must be checkable (URL), owned (enteredBy), and verified.
    if (row.evidenceClass === "measured_pr") {
      if (row.prUrl === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prUrl"],
          message: "a measured_pr row must carry prUrl so any reader can check the PR exists; prUrl is optional only for synthetic examples",
        });
      }
      if (row.enteredBy === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["enteredBy"],
          message: "a measured_pr row must state enteredBy (pseudonym): a row nobody owns is a row nobody can be asked about",
        });
      }
      if (row.verifiedAgainst === "unverified") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["verifiedAgainst"],
          message: 'unverified rows are quarantined out of the measured class: verify the AUTOMATIC fields against "gh-api" or by "manual-review" before ingest, or keep the row synthetic',
        });
      }
    }
    const reworkNull = row.reworkFraction === null;
    const basisUnavailable = row.reworkFractionBasis === "unavailable";
    if (reworkNull !== basisUnavailable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reworkFractionBasis"],
        message: reworkNull
          ? "reworkFraction is null but the basis claims a measurement method; a missing number has no basis"
          : 'reworkFraction carries a value but its basis is "unavailable"; a number without provenance is not a measurement',
      });
    }
  },
);

export type ReviewObservation = z.infer<typeof ReviewObservationSchema>;

/** Stable identity: one row per PR. Duplicate detection keys on this. */
export function reviewObservationId(row: Pick<ReviewObservation, "repositoryId" | "prNumber">): string {
  return `${row.repositoryId}#pr-${row.prNumber}`;
}

// ---------------------------------------------------------------------------
// Field provenance — who produces each field
// ---------------------------------------------------------------------------

export type ReviewFieldProvenance = "AUTOMATIC" | "HUMAN_ENTRY" | "DERIVED";

export const REVIEW_FIELD_PROVENANCE: Record<
  keyof z.infer<typeof ReviewObservationBaseSchema>,
  { provenance: ReviewFieldProvenance; source: string }
> = {
  schemaVersion: { provenance: "AUTOMATIC", source: "constant, set by tooling" },
  evidenceClass: {
    provenance: "AUTOMATIC",
    source: "set by the ingest path: real collection writes measured_pr; fixtures write synthetic_example",
  },
  verifiedAgainst: {
    provenance: "HUMAN_ENTRY",
    source: "collector states how the row's AUTOMATIC fields were cross-checked (gh-api re-derivation or a second human's manual review); unverified rows cannot be measured-class",
  },
  repositoryId: { provenance: "AUTOMATIC", source: "git remote / PR API repository slug" },
  prNumber: { provenance: "AUTOMATIC", source: "PR API `number`" },
  prUrl: { provenance: "AUTOMATIC", source: "PR API `html_url`" },
  itemSizeClass: {
    provenance: "HUMAN_ENTRY",
    source: "declared size of the backlog item; unverifiable at plan time (G1 caveat travels with it)",
  },
  declaredEffortHours: { provenance: "HUMAN_ENTRY", source: "item's declared human-equivalent effort, if sized" },
  itemClass: { provenance: "HUMAN_ENTRY", source: "one task-type label chosen by the collector" },
  authorship: {
    provenance: "HUMAN_ENTRY",
    source: "auto-suggested from Co-Authored-By commit trailers; human confirms (trailers under-report mixed authorship)",
  },
  reviewerPseudonyms: { provenance: "HUMAN_ENTRY", source: "pseudonym map held outside the repository" },
  reviewRounds: { provenance: "AUTOMATIC", source: "count of PR review submissions (gh api reviews)" },
  reviewServiceMinutesByRound: {
    provenance: "HUMAN_ENTRY",
    source: "reviewer's own attention-minutes log, recorded at review time (procedure §4); NOT wall time",
  },
  queueWaitHoursByRound: {
    provenance: "AUTOMATIC",
    source: "review-requested/push event → first reviewer response, per round, from PR event timestamps",
  },
  reworkFraction: {
    provenance: "DERIVED",
    source: "token telemetry (AI-authored) or commit-diff share when derivable; human estimate otherwise; basis field says which",
  },
  reworkFractionBasis: { provenance: "HUMAN_ENTRY", source: "collector states how reworkFraction was obtained" },
  integrationConflicts: { provenance: "AUTOMATIC", source: "merge-conflict / rebase events on the PR branch" },
  filesChanged: { provenance: "AUTOMATIC", source: "PR API diff stat" },
  linesAdded: { provenance: "AUTOMATIC", source: "PR API diff stat" },
  linesDeleted: { provenance: "AUTOMATIC", source: "PR API diff stat" },
  openedAt: { provenance: "AUTOMATIC", source: "PR API `created_at`" },
  closedAt: { provenance: "AUTOMATIC", source: "PR API `merged_at` or `closed_at`" },
  outcome: { provenance: "AUTOMATIC", source: "PR API merged flag" },
  calendarSpanDays: { provenance: "DERIVED", source: "closedAt − openedAt in days; consistency-checked to 0.1 day" },
  notes: { provenance: "HUMAN_ENTRY", source: "collector free text; must not name a person" },
  enteredBy: { provenance: "HUMAN_ENTRY", source: "pseudonym of the human who entered the HUMAN_ENTRY fields" },
  capturedAt: { provenance: "AUTOMATIC", source: "ingest tool argument (--captured-at); tooling reads no clock" },
};
