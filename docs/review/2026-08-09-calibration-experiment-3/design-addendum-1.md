# Addendum 1 to the experiment 3 design — committed BEFORE the paid run

Date: 2026-08-09, after the independent pre-spend/size review (verdict:
REVISE FIRST, one blocking item; size label judged honest at ~2.0x) and
before any live execution.

## 1. The exact flag set (the blocking item)

Design §3 planned an impl-$25 + evaluator-$6 = $31 reservation against the
$30 combined ceiling. The harness's own cost guard refuses any
configuration where the two per-session ceilings exceed the combined
ceiling (a whole run must fit inside it), so that launch would have been
refused at authorization time and forced an improvised deviation at the
moment of spend. Fixed now, pre-registered:

    --max-implementation-cost-usd=25
    --max-evaluator-cost-usd=5
    --max-combined-cost-usd=30
    --max-live-runs=1

25 + 5 = 30 ≤ 30 satisfies the guard; both figures respect the owner's
authorization ($25 implementation / $30 combined; the evaluator ceiling is
OURS to set below it, and $5 is ~9x the worst evaluator actual ever
observed, $0.54). Ledger reservation becomes $30, ≤ the $41.30 remaining.
§3's "$31" is corrected by this addendum; the frozen records are untouched.

## 2. Recorded deviations (design §7)

- **Review ordering**: design §2 promised the size-honesty review BEFORE
  freezing. The freeze (990de36) preceded the review, which ran
  post-freeze/pre-spend, following the owner's numbered order
  (pre-register → review). The reviewer judged the 4h label honest
  (independent estimate ~3h central vs the exp-2 task's ~1.5h on the same
  scale — ratio ~2.0x, range 1.8–2.5x, and the ratio is all S1/S2
  consume), so no re-freeze is needed; the ordering deviation is recorded
  here.
- **Criterion-3 wording defect knowingly carried**: the criterion text
  names the pinned sha while the executed check diffs against the setup
  commit (pin + install artifacts) — flagged by experiment 2's review "to
  fix for experiment 3" and nonetheless cloned into this task before
  freezing. Execution is correct (proven over 8 valid runs); the wording
  stays wrong in the frozen record and is recorded here rather than edited.

## 3. Advisories adopted for the report

- The size axis actually varied is "prescribed content volume at fixed
  deliberation" — both statements are near-dictation specs. A size
  conclusion from this experiment must not be read as generalizing to
  design-heavy 4h tasks.
- The evaluator-cost watch item and the `type IgnoreRule =` alias gap
  (an alias would pass every deterministic check; interface-vs-alias does
  not affect any measured quantity) are noted, not acted on.
- If the run hits the 60-turn ceiling it is invalid by gate
  (limit_reached), the spend is bounded by the turn count (~$1–3 at
  observed burn), and the standing repair policy halts further paid runs.
