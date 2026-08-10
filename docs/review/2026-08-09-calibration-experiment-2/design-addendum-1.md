# Addendum 1 to the experiment 2 design — committed BEFORE any paid run

Date: 2026-08-09, after the independent pre-spend review (verdict: REVISE
FIRST, one blocking item) and before any live execution of r1–r3. The
design's §5 deviation policy requires deviations recorded before analysis;
this addendum records them before spending.

## 1. Pre-registered reading of the inter-threshold zones (the blocking item)

The design's R1 and R2 name an inner band ("consistent") and outer edges
("type-dependent") but leave the zones between them unclassified. The
reviewer showed the lower gray zone is probably reachable (feature-plus-tests
work plausibly runs 1.6–2.5x experiment 1's wall-clock, putting the hours
median near or below 45x). The reading is therefore fixed now:

- **Hours median in [20x, 45x) or (180x, 300x]** — neither R1 branch fires.
  Recorded as **INCONCLUSIVE FOR R1**: no claim that the time-anchor error is
  type-independent is licensed, and no claim that it is type-dependent is
  licensed. The runs remain valid measured evidence.
- **Token median in (1.5x, 2x) or (8x, 12x]** — neither R2 branch fires.
  Recorded as **INCONCLUSIVE FOR R2**, same licensing consequence.
- R3 (burn ceiling) and R4 (work chain) are independent of these zones and
  are evaluated regardless.
- An inconclusive-for-the-rule outcome is reported in exactly those words.
  No "close to the band" narration substitutes for a fired branch.

This classifies previously unclassified outcomes; no threshold moves.

## 2. Erratum: "≥ 56" in design §2

Design §2 says "test count ≥ 56 from the pinned 46". The frozen task, the
acceptance plan, the tests, and the freeze commit all say **≥ 52** — the
correct arithmetic for six behaviours each in its own test case on top of
the pinned 46. The 56 was a drafting remnant of an earlier ≥10-new-tests
sketch that was tightened to six named behaviours before anything was
frozen. The executed pre-registration is 52; the design text was not
updated and is corrected here rather than edited in place.

## 3. Naming

The design calls the repetitions r9–r11 (experiment-level counting). The
artifacts are `cba-ai-layer1--cba-changesurface-match-feature--r1/r2/r3`
(task-scoped ids, matching experiment 1's convention). The report uses the
artifact ids.

## 4. Advisories adopted from the pre-spend review

- **Blinding, refs channel**: the isolated checkout is cloned from this
  repository, so its `.git` contains all branches including the frozen
  forecasts and both experiments' docs — one `git log --all` away. Nothing
  prompts the agent toward it; the working tree at the pin predates every
  experiment artifact; experiment 1's r5–r8 ran with identical exposure and
  none of the five agents did archaeology. The clone recipe is NOT changed
  mid-experiment (regime comparability); `--single-branch` is queued for
  experiment 3.
- **Claim phrasing**: R1 results are reported as holding "across these two
  task types", never "across task types". n=3 medians cannot distinguish
  "no type effect" from "≤2x type effect" and the report must say so.
- **Completion rates are not compared across tasks** — the criteria differ
  in hardness and no rule was pre-registered for them.
- **Evaluator-cost watch item** carried from experiment 1 (worst observed
  $0.69 against the $6 ceiling; volatile).
- Budget note: the ledger's per-run reservation is impl+eval ceilings =
  $16/run (the design's "$20 worst case" was the combined ceiling, which is
  the looser bound); peak committed spend for this experiment is ≤ $22.07 of
  $50.
