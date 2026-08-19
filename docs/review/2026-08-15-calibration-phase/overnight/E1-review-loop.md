# E1 — Review-loop instrumentation: schema, tooling, collection procedure

Agent X (experiment designer), overnight phase, 2026-08-15. FREE work
only: everything below is committed schema/tooling/procedure; no paid
run, no slot, no production change. Basis: consolidated report §15 (E1 is
"the single highest-value measurement"), round4/agent-B-crosshorizon.md
(review service time is THE calendar driver, 16× injectable; G8 refuses
calendar output while it is a PRIOR).

## 1. What E1 measures and why it unlocks calendar

The corpus cannot contain the review loop by construction — the harness
has no reviewers. Consequently the program-level binding constraint
(review service time per item) carries provenance PRIOR, and the G8
prior-provenance gate refuses calendar and total-delivery-cost outputs.
E1 collects ~30 real PR/review observations across ≥3 projects and
converts these links from PRIOR to MEASURED:

| link | today | after E1 |
| --- | --- | --- |
| review service time / item | PRIOR (0.2–12 h/item, 16× injectable on calendar) | measured distribution + lognormal fit |
| review rounds q | PRIOR (1–3) | measured per item class and authorship |
| rework fraction f | PRIOR (all-success corpus has zero information) | measured, with basis stated per row |
| queue wait | PRIOR (absent from every model) | measured per round |
| integration conflicts | PRIOR (+0–15%) | measured count per PR |
| calendar span / item | derived from priors | measured, cross-checked against its own timestamps |

G8 consequence, stated exactly: once the review-service link is MEASURED
with ≥30 eligible rows, the long-horizon engine may emit calendar bands
again (with all other gates intact). Nothing else in the program unlocks
that output.

## 2. The observation schema (committed, versioned)

`packages/evals/src/calibration/prototype/review-observation.ts` —
zod, `schemaVersion: "review-observation/1"`, closed shape (unknown keys
refused). One row per TERMINAL PR (merged or closed-unmerged; an open PR
is not an observation yet; abandonment is data — the failure branch).

Fields, with provenance marked (the file enforces the marking: a test
fails if a field lacks a provenance entry):

| field | type | provenance |
| --- | --- | --- |
| schemaVersion | literal | AUTOMATIC (tooling) |
| evidenceClass | measured_pr \| synthetic_example | AUTOMATIC (ingest path) |
| verifiedAgainst | gh-api \| manual-review \| unverified | HUMAN-ENTRY (anti-fabrication; see below) |
| repositoryId, prNumber, prUrl | identity | AUTOMATIC (PR API); **prUrl REQUIRED on measured rows** |
| itemSizeClass | xs/small/medium/large | HUMAN-ENTRY (declared; G1 caveat travels with it) |
| declaredEffortHours | number \| null | HUMAN-ENTRY |
| itemClass | feature/bug_fix/test_expansion/refactor/docs/infra/integration/other | HUMAN-ENTRY |
| authorship | ai_authored/human_authored/mixed | HUMAN-ENTRY (auto-suggested from Co-Authored-By trailers; human confirms) |
| reviewerPseudonyms | rev-* array | HUMAN-ENTRY (mapping outside repo) |
| reviewRounds (q) | int ≥1 | AUTOMATIC (review submissions) |
| reviewServiceMinutesByRound | number[q] | **HUMAN-ENTRY — the E1 payload** |
| queueWaitHoursByRound | number[q] | AUTOMATIC (event timestamps) |
| reworkFraction (f) | 0–1 \| null | DERIVED (telemetry/diff) or HUMAN estimate; basis field says which |
| reworkFractionBasis | token_telemetry/commit_diff_share/human_estimate/unavailable | HUMAN-ENTRY |
| integrationConflicts | int | AUTOMATIC |
| filesChanged, linesAdded, linesDeleted | int | AUTOMATIC (diff stat) |
| openedAt, closedAt, outcome | ISO / enum | AUTOMATIC |
| calendarSpanDays | number | DERIVED, consistency-checked to 0.1 day against its own timestamps |
| notes, enteredBy | text / rev-* | HUMAN-ENTRY (must not name a person); **enteredBy REQUIRED on measured rows** |
| capturedAt | ISO | AUTOMATIC (argument — the tooling reads no clock) |

**Anti-fabrication obligations (E's code-review fix, schema-enforced).**
An internally-consistent row is cheap to fabricate, so a
`measured_pr` row must be checkable, owned, and verified: `prUrl` and
`enteredBy` are REQUIRED for the measured class (optional only on
synthetic examples), and `verifiedAgainst` must state how the AUTOMATIC
fields were cross-checked — `gh-api` (collector re-derived them from the
PR API) or `manual-review` (a second human compared the row against the
PR page). `verifiedAgainst: unverified` is QUARANTINED out of the
measured class by the schema itself: such a row can only exist as a
synthetic example, and the ingest tool refuses it into a measured corpus
at validation, before any corpus logic runs. Tested end-to-end,
including the exact fabrication path (synthetic content relabeled
measured): it dies at validation.

Cross-field validation is structural, not conventional: per-round arrays
must have exactly q entries; a PR cannot close before it opens; the
derived span must agree with its own timestamps; a rework fraction
without a basis (or a basis without a fraction) is refused.

Why service minutes are HUMAN-ENTRY and not derived from PR timestamps:
wall time between review events includes queue wait, context switching,
and nights; deriving "service time" from it would re-derive the calendar
from the calendar and make the bottleneck analysis circular. The
reviewer's own attention-minutes log is the measurement; queue wait is
captured separately and automatically.

## 3. Ingestion tool (committed, free)

`packages/evals/scripts/review-corpus-ingest.ts`:

```
pnpm --filter @cba/evals exec tsx scripts/review-corpus-ingest.ts \
  --input=batch.csv --captured-at=2026-08-20T00:00:00Z [--dry-run]
```

- Reads CSV (RFC-4180 subset; list cells `;`-separated; column names =
  field names) or JSON (array or `{observations: [...]}`).
- Validates every row against the schema; ANY invalid row refuses the
  whole batch with per-line issues (all-or-nothing: a 96%-valid corpus is
  a file whose provenance nobody can state).
- Appends to the versioned corpus
  `packages/evals/results/calibration/review-corpus-v1.json` (created
  empty on first use; immutable once committed — a correction produces
  v2, mirroring corpus-v1→v2 precedent).
- Duplicate detection on `repositoryId#pr-N` — against the corpus and
  within the batch; `--skip-duplicates` allows idempotent re-ingest.
- Evidence-class separation is enforced by refusal, not weighting: a
  measured corpus refuses synthetic rows, a fixture corpus (path must
  contain "synthetic", flag `--synthetic-fixture` required) refuses
  measured rows. All test data is labeled `synthetic_example`.
- Deterministic: `--captured-at` is an argument; same inputs, same bytes.

Tests: `review-observation.test.ts` (13) + `review-corpus.test.ts` (27),
all rows synthetic and labeled as such.

## 4. Collection procedure (~30 PRs, ≥3 projects)

**Scope.** Target: ≥30 terminal PRs, of which ≥10 AI-authored and ≥10
human-authored, across ≥3 distinct projects/repositories, ≥3 distinct
reviewers. Consecutive PRs, not curated ones — selection on "interesting"
PRs would bias q and f downward exactly as trimming bad runs would have
biased tokens. Every terminal PR in the collection window is a row;
exclusions require a written reason in the corpus notes.

**Cadence.** Two entry points:

1. AT REVIEW TIME (per reviewer, ~30 seconds per round): the reviewer
   notes attention minutes for the round they just completed (timer or
   honest estimate; estimates are marked in `notes`). This is the only
   discipline the procedure needs to survive; everything else is
   recoverable after the fact.
2. WEEKLY BATCH (collector, ~5 min/PR): for each PR that reached a
   terminal state that week, fill the CSV row — AUTOMATIC fields from
   `gh pr view <n> --json number,url,createdAt,closedAt,mergedAt,reviews,files,additions,deletions`
   plus `gh api repos/:owner/:repo/pulls/<n>/reviews` for round
   timestamps; HUMAN-ENTRY fields from the reviewer log and item
   tracker; VERIFY the automatic fields (re-derive via gh api, or have a
   second person check the row against the PR page) and set
   `verifiedAgainst` accordingly — an unverified row cannot enter the
   measured corpus; run the ingest tool with `--dry-run`, fix issues,
   ingest, commit the corpus change.

**Pseudonymization.** Reviewers appear only as `rev-<token>`. The
mapping pseudonym→person lives in the collector's private notes, outside
the repository, and is never committed anywhere. The schema regex
refuses non-pseudonym reviewer strings; `notes` must not name people.

**Rework fraction basis, in priority order:** token telemetry (AI items
with usage capture; requires the E2-i1/i2 harness items for full
coverage), commit-diff share (LOC changed after first review / total),
human estimate (marked). The basis is a field, so mixed-basis analysis
can condition on it.

**Consistency audits (free, weekly):** re-run ingest `--dry-run` on the
accumulated corpus (schema drift check); spot-check 2 rows/week against
the PR API; verify the AI/human mix is not drifting toward easy PRs.

## 5. Completion criterion and analysis plan (pre-stated)

E1 is COMPLETE when: ≥30 eligible measured rows, ≥10 per authorship
class (ai/human), ≥3 projects, ≥3 reviewers, every row's per-round
service minutes present (no imputation), and the corpus committed.

Pre-stated analyses (no fitting before completion; the corpus is
analyzed once, like corpus-v2):

1. Review service time per item: lognormal fit by itemSizeClass and
   authorship; report median, logSD, and the AI-vs-human contrast with
   its CI. This number replaces the 0.2/4.05/12 h prior three-point.
2. q (rounds) and f (rework): empirical distributions; the q·f joint
   feeds the attempt-based aggregation's rework multiplier directly.
3. Queue wait vs service time decomposition — the queueing input the
   scheduler needs (calendar = f(service, queue, capacity), not summed
   agent-hours).
4. Integration conflict rate per PR, by class.
5. Calendar span reconciliation: span vs (queue + service + rework
   turnaround) — the residual is the unmodeled calendar term and gets
   reported, not absorbed.

Sample-size honesty: with ~30 rows and logSD plausibly ≈ 0.6–1.0 (review
times vary more than tokens), the median's 90% CI is ×/÷ ~1.2–1.35 —
enough to kill or confirm the 16× prior span and to price the
bottleneck; NOT enough for per-class × per-authorship cells (2×4 grid) to
each be tight. The pre-registered headline is therefore the pooled
median + the ai/human contrast only; per-class numbers are exploratory
until the corpus grows.

**What flips at completion:** review-service provenance PRIOR→MEASURED;
G8 unlocks calendar bands; the feasibility screen's ×0.1/×2.7/×10
becomes a measured multiple; E2's review-bottleneck hypothesis gets its
denominator.

## 6. Costs and risks

Zero agent spend. Human cost: reviewer logging ~30 s/round (~25 min
total across 30 PRs at q≈1.5), collector ~5 min/PR weekly (~2.5 h
total). Risks: (a) logging discipline decays — mitigated by the 30-second
protocol and the weekly audit; (b) selection toward clean PRs — mitigated
by the consecutive-PR rule; (c) reviewer observer effect (logging changes
reviewing) — accepted and noted; the bias direction (slightly more
deliberate reviews) is conservative for the bottleneck question.
