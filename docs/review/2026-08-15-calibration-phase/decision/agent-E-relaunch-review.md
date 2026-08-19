# Agent E — adversarial review of the semver r1 relaunch proposal

Date: 2026-08-17. Case: cost-guard refusal of semver r1 (log
`benchmark-checkouts/semver-r1-live-runner.log`), proposed config-only repair + retry under
the owner's standing autonomy policy (2026-08-17). Everything below verified directly from
`cost-guard.ts`, `run-authorization.ts`, `benchmark-run.ts` (preflight), the ledger and
authorization diffs in the working tree, the committed frozen record, and the runner log.

**Verdict: CONDITIONS — and the proposed relaunch configuration must NOT be used as
written: it will be refused again (and burn the bumped slot). The corrected configuration
exceeds the owner's granted $4.00 envelope, so one owner line is required before spend.**

---

## (a) The guard arithmetic — the proposal fails it as written

Verified facts: frozen pessimistic implementation cost **$8.171216** (committed record);
the refusal fired BOTH clauses (log): combined-fit ($8.17 + $1.50 reserved = $9.67 > $4.00
remaining) AND implementation-ceiling fit ($8.17 > $2.50).

The proposal raises only the combined ceiling to $10 and **keeps impl $2.50**. But
`cost-guard.ts` checks the pessimistic estimate against the implementation ceiling
independently, in TWO places — `authorizePaidExecution` ("the frozen forecast's worst-case
implementation cost … exceeds the implementation ceiling") and `BenchmarkBudget.authorizeRun`
(same check, same message; it is the second line in the log). **At combined=10 with impl
$2.50 the run is refused again, spending $0 and consuming the freshly-bumped slot.**

Minimal passing configuration (all four inequalities verified against the code):
**impl $8.50 / evaluator $1.50 / combined $10.00** —
8.171216 ≤ 8.50 ✓; ceilings-fit 8.50 + 1.50 = 10.00, refusal requires strictly `>` combined,
equality passes ✓; projected 0 + 8.171216 + 1.50 = 9.671216 ≤ 10 ✓; maxLiveRuns ✓.

**Does anything else scale with the combined ceiling? No** — verified: `combinedUsd` appears
only in the ceilings-fit check, the projected-fit check, and `remainingCombinedUsd` gates on
session STARTS. No session ceiling derives from it. **But the proposal's exposure claim is
wrong twice:** (i) reservations use the pessimistic ESTIMATE + evaluator ceiling
($9.67), not "impl+eval ceilings = $4.00"; (ii) the ledger's worst-case booking under the
corrected config is impl+eval ceilings = **$10.00**, not $4.00. Real incremental exposure of
the corrected config vs the (unlaunchable) $2.50 config is small but nonzero: no config
stops mid-session billing (the guard's own header says so — TERMINAL enforcement only), so
the delta is (i) an implementation settling in ($2.50, $8.50] no longer poisons the batch,
so its evaluator starts: ≤ $1.50 in that tail; (ii) such a run becomes an admissible
measurement instead of a refused record — which actually AGREES with the owner's
"inefficiency is data" measurement directive; the $2.50 figure was booking control, not
evidence policy. Expected settle unchanged: $1.1–1.3.

**The envelope conflict that forces escalation:** the owner's auth-7 aggregate cap is
$4.00, visibly derived from $2.50 + $1.50 — the exact ceilings that cannot launch this run.
The corrected config's guard-modeled worst case is **$9.67 > $4.00**, and I verified the
aggregate machinery cannot preventively bound a single run: `benchmark-run.ts`'s preflight
refuses only when SETTLED ≥ cap (currently $0.0611, the smoke) or on the
largest-settled×remaining projection ($0.0611) — a first-run worst case is structurally
invisible to it. Under auth-5's own lesson (the grant's stricter words beat the design's
needs), an autonomous relaunch whose modeled worst case is 2.4× the granted cap would
repeat the pattern this module exists to prevent. **Condition 1: obtain one owner line
amending auth-7 (raise aggregateCapUsd to $10, or explicit ack "guard-modeled worst case
$9.67 accepted; expected $1.1–1.3 unchanged") before relaunch.** The standing policy covers
autonomous repair of the apparatus; it does not cover revising a number the owner granted.

## (b) Slot interpretation — complies, both sides argued

- **Strict-launch side:** `run-authorization.ts` deliberately consumes BEFORE the guard
  ("a run refused after consumption burns a slot and spends nothing; the defect this
  prevents — spending without a slot — is not reachable") and states "a retry of the same
  run id is a new paid attempt and costs a new slot." The counter's history includes
  auth-5, created precisely because interpretation once expanded a grant. Reinterpreting
  consumed slots post-hoc is the thing this file exists to forbid.
- **Executions side:** the owner's standing policy (2026-08-17) is itself a grant, and its
  operative words say slot limits mean ACTUAL EXECUTIONS and zero-spend pre-agent failures
  may be repaired and retried autonomously after independent adversarial review. Zero
  execution occurred: $0.00 batch spend (log), no reservation, no ledger entry (verified —
  the only ledger delta is the smoke's $0.0611 settle), no model call, no checkout.
- **Ruling:** the two are compatible and the proposal uses the file's own designed
  amendment channel: keep the consumed entry exactly as recorded (the counter never lies),
  bump `maxLiveExecutions` 1→2 by committed edit. **Condition 2:** the note must quote the
  standing policy's operative words verbatim (the file's stated rule for grants), state
  that authorized EXECUTIONS remain ONE, link this review, and state that a second refusal
  of any kind stops — no further self-bump; escalate.

## (c) Record restore — already clean; verify at launch

At review time `git status`/`git diff` on `results/benchmark/` are EMPTY: the tree equals
HEAD (commit 1917189). The committed r1.json is the frozen pre-execution record — keys
{preExecution, forecast, outcome.status="unavailable" with the freeze-time reason}, no
execution block, pessimistic $8.171216 — i.e. frozen bytes ≡ git HEAD already; the runner's
rewrite is not present (restored before this review or never persisted). **Condition 3:**
re-verify `git diff --exit-code` on the record path immediately before relaunch, and amend
the repair procedure: any future refused-run rewrite is archived (e.g. beside the runner
log) BEFORE `git restore`, so "every failed attempt preserved" is satisfied by artifact,
not only by log. For THIS attempt the preserved evidence is the runner log + the consumed
entry + this review — adequate at $0 with no measurement content.

## (d) Double-consume / double-settle — no path found

- The refused attempt wrote NO ledger entry (verified by diff): nothing to double-settle.
  The retry books one reservation and settles once.
- Slot consumption is per-attempt by design; the bump exists precisely to fund attempt #2.
  Residual risk: a mis-typed relaunch config refuses again and exhausts the bumped quota —
  mitigated by Condition 4.
- Aggregate preflight re-verified with current numbers: settled $0.0611 < $4.00; projection
  uses largest settled ($0.0611) × remaining (1) — passes; after the owner amendment it
  passes trivially.
- The smoke (auth-7-smoke, 1/1, settled $0.0611) is NOT re-run; its grant is exhausted and
  nothing in the proposal touches it. ✓

## Conditions (all four binding)

1. **Owner line first** (envelope): amend auth-7's aggregate cap to $10 or ack the $9.67
   guard-modeled worst case; then relaunch with **impl $8.50 / eval $1.50 / combined
   $10.00** — not the proposed $2.50/$1.50/$10, which cannot pass.
2. **Bookkeeping note** quotes the standing policy verbatim, preserves the consumed
   attempt, states executions remain ONE, links this review, and pre-commits to
   stop-and-escalate on any second refusal.
3. **Record freshness**: `git diff --exit-code` on r1.json pre-launch; archive-then-restore
   procedure adopted for any future rewrite.
4. **Free pre-flight**: same-day free gate rerun (proposed — keep), plus one dry-run
   invocation and a printed check of the three guard inequalities with the exact ceilings
   before the live flag is added (dry runs consume no slot — verified: consumption sits on
   the live path only, and the auth file shows only live attempts).

With conditions 1–4 met: retry approved. Without condition 1, this is a REJECT-escalate:
the relaunch would either fail the guard again (as proposed) or exceed the owner's granted
envelope (as corrected) — and the second failure mode is the auth-5 pattern with better
paperwork.

---

# VERDICT-2 (2026-08-17) — after H's forecast-admission decoupling (commit b550642)

Commit b550642 dissolves VERDICT-1's central conflict: the pessimistic forecast is now
tested against a separate admission ceiling that authorizes no spend, so no owner-granted
number needs raising. I verified the six owner properties adversarially — by constructing
violation attempts against the real code and the real auth/ledger numbers
(`scripts/scratch-e/verify-admission.ts`, scenarios S1–S6), not by reading the tests alone.

1. **Admission cannot authorize spend — HOLDS.** Grep of every `forecastAdmissionUsd` use:
   flag parse (benchmark-run.ts 202/240/387), guard admission inequality + summaries
   (cost-guard.ts 239/338–354/424/430), budget admission inequality (524–543). It reaches
   no reservation (`reserveExperimentSpend` books `implementationUsd + evaluatorUsd`,
   line 349 — verified verbatim), no settle, no budget arithmetic
   (`spentUsd`/`remainingCombinedUsd` untouched). Constructed sweep: admission 10 vs
   10,000 → identical authorization, ceilings, settles, remaining budget [S1].
   `projectedBatchSpendUsd` still shows the $8.17 estimate in admission mode — checked:
   zero consumers outside cost-guard.ts and tests; informational only (minor display
   inconsistency, non-blocking).
2. **Implementation cap — HOLDS** (terminal semantics unchanged): under admission $10, a
   $2.51 settle breaches, exhausts the batch, and the evaluator is refused [S2].
   Mid-flight unstoppability is unchanged from all prior runs and was always disclosed.
3. **Evaluator cap — HOLDS**: $1.44 settle against a $1.43 ceiling breaches [S3]
   (H's test proves the same at $1.50).
4. **$4.00 group exposure — HOLDS ONLY WITH A ONE-CENT-CLASS CORRECTION.** H's PROPERTY-4
   test covers the run's booking ($4.00 fits combined $4.00) but omits the already-settled
   auth-7-group smoke ($0.0611, counted against the same cap per the owner's grant note).
   With the real ledger: eval $1.50 → group worst case $4.0611 > $4.00 (literal violation);
   **eval $1.43 → $3.9911 ≤ $4.00** [S4]. Trimming a ceiling downward is within autonomy
   (grants cap, they do not mandate); $1.43 remains ~2× the worst observed evaluator
   settle ($0.72), the pre-spend's own sizing rule.
5. **No retry/double-booking bypass — HOLDS.** Sequencing verified in benchmark-run.ts:
   aggregate preflight → consume slot → `budget.authorizeRun` (where the 08-17 refusal
   fired) → reservation → pipeline. The refused attempt left no ledger entry (verified by
   diff); repeated refusals book zero and a subsequent admissible attempt books exactly
   once (H's test + my code trace).
6. **Comparability — HOLDS.** Diff scope is exactly 3 files (benchmark-run.ts,
   cost-guard.ts, new test); frozen record, forecast, task, acceptance, evaluator config,
   and measurement semantics untouched; absent-flag behavior is byte-for-byte the old
   guard (both original refusals reproduce [S6]). The ONE disclosed difference vs the
   express runs' configuration is the guard's admission arithmetic itself.

Full suite re-run by me: **evals 31 files, 884/884 passed** (853 prior + 31 new
admission tests); the exact retry parameters authorize cleanly with the booking printed
as $3.93 of $4.00 [S5].

**VERDICT-2: APPROVE-RETRY** — VERDICT-1's Condition 1 (owner escalation) is dissolved;
Conditions 2–4 stand (slot bump 1→2 with the policy-quoting note before launch; record
freshness `git diff --exit-code` on r1.json; free gate rerun + one dry-run first).
Exact launch argv (three deltas from the refused command: `--max-evaluator-cost-usd`
1.5→1.43, `--forecast-admission-usd=10` added, all else identical):

```
pnpm --filter @cba/evals run benchmark:run -- --live \
  --run=semver--semver-subset-test-expansion--r1 \
  --confirm=semver--semver-subset-test-expansion--r1 \
  --billing=api_credits \
  --checkout-source=C:/Users/fenlei/Downloads/cba/semver-checkout \
  --install-command="npm install --no-audit --no-fund" \
  --warmup-command="npx tap" \
  --max-implementation-cost-usd=2.5 \
  --max-evaluator-cost-usd=1.43 \
  --max-combined-cost-usd=4 \
  --max-live-runs=1 \
  --evaluator-max-turns=60 \
  --forecast-admission-usd=10
```

Guard-verified for this argv: admission 8.171216 ≤ 10 (both clauses); booking
2.50 + 1.43 = 3.93 ≤ 4.00; group worst case 0.0611 + 3.93 = 3.9911 ≤ 4.00; ceilings-fit
3.93 ≤ 4.00; expected settle ~$1.1–1.3 unchanged.
