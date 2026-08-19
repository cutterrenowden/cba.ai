# Agent E — final pre-decision selection review (owner-required)

Date: 2026-08-15. Scope: (1) semver selection-bias confirmation
(`decision/semver-prespend.md` + `overnight/task-proposal-semver-subset.md` +
`overnight/agent-D-repo-sentinel.md`); (2) one-pass sanity on `decision/e4-tiers.md` and
`decision/e2-readiness-gate.md`. All boundary numbers below recomputed by hand from the
documents' own stated inputs.

---

## 1. Semver selection bias — ruling: **CONDITIONAL (three named fixes; selection itself is clean)**

### 1a. Was the cell chosen because C6 is expected to win there?

D explicitly predicts the floor wins ("we expect the floor to win on run 1", §5/§6) and chose
the cell that maximizes C6-vs-C2d divergence. Choosing the point of maximum disagreement is
textbook discrimination design, not bias — PROVIDED the rival can win and the favorite can be
embarrassed. Both tests give a split result:

- **The rival can win, and the falsifier is stated.** H-floor's falsification conditions are
  preregistered (C₁ ≤ 34.4k or sustained M ≤ 39.2k), the mapping's own 2σ band [24.9k, 39.2k]
  is the mapping-side region, and a mapping-side run 1 forces replication rather than dismissal.
  A curve-side result is explicitly costed as "the floor+budget model loses its central
  mechanism and the chain redesign must be revisited." That is a real embarrassment channel.
- **But the favorite's OTHER half cannot be embarrassed as designed.** C6 is floor + budget.
  The floor readout (A) is a near-foregone mechanical confirmation — the doc admits this,
  adopting my overnight scoping verbatim. The decision readout (M) is scored as a two-way
  contest: everything ≥ 42.0k counts as "floor+budget side." Yet M ∈ [42k, ~50k] — entirely
  possible if the exploration budget shrinks on a 6.9k-LOC repo — would mean B̂ = M − C₁ ≈
  3–10k versus the express budget 16.95k the C6 prediction uses: the floor confirmed but the
  TASK-KEYED BUDGET component impeached (the open G(repo) question answered against C6's
  current parameterization). The termination rule scores that outcome as a C6 win and stops at
  run 1. **Fix 1 (required): preregister a secondary budget readout — report B̂ = M − C₁
  against the express test-expansion budget band (16.95k ×/÷ its within spread); B̂ outside
  ~[10k, 28k] impeaches C6's budget parameterization even under a floor-side verdict, and must
  be stated in the run report, not absorbed.** With Fix 1, the experiment can embarrass both
  rivals and both halves of the winner; without it, the most probable outcome is scored as an
  unqualified C6 confirmation when it may in fact be half a refutation.

### 1b. Who profits from each outcome?

Structural asymmetry, correctly stated in §6 but not in the survey framing: the run CANNOT
touch C2d inside its validated 21k–113k LOC range under ANY outcome. Floor wins → the
mapping's below-range extrapolation is impeached (which round 3 never endorsed anyway); curve
wins → C6's mechanism breaks. So the experiment buys mechanism information about C6 and about
the mapping's extrapolation — it is NOT the "C2d/C6 tie-breaker" the survey commit title
claims (`bb6d0cc: "semver wins the C2d/C6 tie-breaker cell"`); the LOGO 0.193-vs-0.195
deployment tie survives all outcomes. **Fix 2 (required): the authorization memo to the owner
must carry §6's scoping sentence as the headline value claim ("rules on the mapping outside
its validated range; the curve's standing inside its range is untouched") and must not
inherit the survey's tie-breaker framing.** The pre-spend doc is already honest here; the
paper trail above it is not.

### 1c. Are the decision boundaries gerrymandered?

No — recomputed, all three derive from stated inputs, none is tuned:

- 42.0k = geometric midpoint √(31,235 × 56,436) = 41,986 ✓ (symmetric between the central
  predictions).
- 39.2k = mapping central × e^(+2×0.113) = 39,150 ✓ (the mapping's own 2σ upper edge).
- Floor-side band lower edge 56,436 × e^(−2×0.180) = 39.4k ✓ with 0.180 = √(0.113² + 0.14²) —
  the budget-variance term is the one my overnight review forced in; it is present.
- No inversion region exists: the mapping band tops at 39.2k < 42.0k, the floor band bottoms
  at 39.4k > 39.2k — neither model's own band reaches into the other's verdict region.
  The gap 39.2–42.0k is honestly labeled ambiguous and triggers continuation.

The asymmetric termination (C6-side run 1 terminates; mapping-side requires 2–3) tilts
procedure toward the expected result, but the error rates are small and roughly balanced —
P(M ≥ 42.0k | mapping true) ≈ Φ(−2.62) ≈ 0.4%; P(M ≤ 39.2k | floor true) ≈ Φ(−2.02) ≈ 2.2% —
and the stated rationale (a between-task budget term does not shrink under same-task
repetition; a surprise must replicate) is the same argument my own audit made. **Fix 3
(minor): state those two single-run error rates in the preregistration so the asymmetry is
visibly risk-based, not preference-based.**

### 1d. Acceptance criterion and mechanics

- **≥107 = measured baseline 95 + 12: verified consistent with the proposal's
  "BASELINE + 12" placeholder and with the express sibling's baseline-plus-N posture.** The
  baseline was measured twice, byte-identical, at the pin. Not gerrymandered — 12 added
  assertions for four behaviour families matches the express task's scale.
- The three freeze-time completions are genuine completions, not scope changes: baseline
  measurement, serial `-j1` + count-keyed acceptance (responding to a real TAP
  nondeterminism defect they found and documented), and the `.npmrc package-lock=false`
  lockfile-mitigation correction (a defect in the original proposal, caught and fixed —
  evidence the verification pass was real).
- Spend table: both models' predicted costs sit far under the $2.50/run ceiling — no
  censoring interaction with the verdict. Caps inside policy. Checklist carries the Exp-4
  repairs.

**Ruling: CONDITIONAL.** The repository/task selection is legitimate maximum-discrimination
design with computed, non-gerrymandered boundaries and a stated falsifier; authorize only
with Fix 1 (budget readout B̂ preregistered), Fix 2 (tie-breaker framing corrected in the
authorization memo), Fix 3 (asymmetry error rates stated).

---

## 2. e4-tiers.md — ruling: **CONFIRMED-UNBIASED (one arithmetic sliver to fix)**

One careful read, against my overnight X-2 objections:

- **Both X-2 fixes landed:** the sim now carries a task random effect (σ_task ∈ {0.10, 0.20},
  corpus baselines at their measured 0.39 spread) and the honest consequences are printed —
  sat-vs-lin drops to 83% even at FULL, "if σ_task ≈ 0.20 even FULL reports undecidable,
  pre-registered"; affirmative-linear verdicts are explicitly forbidden at MINIMAL/MODERATE
  ("linear remains unfalsified to N≈100" is the mandated phrasing). The quad-world
  unpayability is handled structurally: the N100 run is entry-gated on the N50 off-ramp, and
  ceiling-hits are converted into decisive evidence by placing decision thresholds BELOW the
  ceilings — censoring now works FOR the superlinearity verdict, not against it. This is the
  correct inversion of the round-overnight censoring bias.
- **One sliver:** at MODERATE, the $13 N100 ceiling maps to ≥17.5M tokens at the central
  rate, but the N100 midpoint is 18.08M ($13.40) — a run censored in the 17.5–18.08M band
  delivers "ceiling-hit" without strictly clearing the threshold, and at a higher realized
  $/token the sliver widens. Fix: raise the N100 tier-local ceiling to ~$13.5, or preregister
  the sliver as "superlinear-flagged, threshold not formally crossed." Same check at N50
  passes with margin ($6 → 8.1M > 6.36M ✓).
- No circularity: thresholds frozen from the overnight §5b before any run; escalation is an
  owner decision with the "NOT justified" ledger attached; validity machinery is uniform
  across tiers. The tier structure spends less to CLAIM less, and says exactly what each
  cheaper tier cannot claim — the opposite of threshold gerrymandering.

## 3. e2-readiness-gate.md — ruling: **CONFIRMED-UNBIASED (two minor notes)**

- **The self-reference is real but correctly handled:** the gate value (σ_test 0.321,
  β 0.851 → ~7 obs/cell) is derived from the simulator's own prior-grade q/f widths — the
  quantities E2 exists to test. The doc names this, ships the derivation as a re-runnable
  seeded script, and pins the FORM of the criterion (posterior share of calendar
  log-variance) as the stable part with re-derivation on E1 data. That is the honest way to
  bootstrap a gate when no measurement exists; A4's bias direction (demands MORE evidence)
  is the safe side. Not circular in the disqualifying sense.
- **Minor note 1:** the convergence claim "E1's ~30-PR target covers the 33%-share gate even
  at sd(ln) ≈ 1.0 (36 ≈ 30)" rounds in its own favor — 36 > 30. Say "nearly covers; extend
  to 36 if the first ~5 observations locate the spread near 1.0."
- **Minor note 2:** the total-n is linear in the cell count (A3, ~2 cells assumed); with 4
  cells the requirement doubles to 28 — the sensitivity row exists, but the headline should
  carry "at ~2 cells" wherever the "~14 PRs" figure travels.
- No censoring bias; the pre-gate protocol's allowed outputs are exactly the simulator's
  ungated channels, and [R5] demonstrates the G8 gate physically refusing the E2 calendar
  under honest labels — the machinery cannot over-claim through the path it documents.

---

## Verdict summary

| Item | Ruling |
|---|---|
| Semver repository/task selection | **CONDITIONAL** — selection legitimate, boundaries computed not gerrymandered, falsifier stated; requires Fix 1 (preregistered B̂ budget readout so a floor-side win cannot mask a budget refutation), Fix 2 (drop the "tie-breaker" value claim from the authorization memo), Fix 3 (state the 0.4%/2.2% single-run error rates) |
| e4-tiers.md | **CONFIRMED-UNBIASED** — X-2 fixes verified landed; fix the $13/18.08M ceiling sliver at MODERATE |
| e2-readiness-gate.md | **CONFIRMED-UNBIASED** — self-reference correctly bootstrapped; fix the 36≈30 rounding and carry the ~2-cell condition with the headline number |
