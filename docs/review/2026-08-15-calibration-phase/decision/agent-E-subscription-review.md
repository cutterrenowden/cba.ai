# Agent E — attack round on the subscription-mode package

Date: 2026-08-17. Scope: (1) H's `claude_subscription` implementation (6f4dbdc, plus the
9e9a7e8 corpus-v3 bookkeeping), (2) D's comparability protocol
(`decision/subscription-comparability.md`), (3) X's E4 redesign
(`decision/e4-subscription-redesign.md`). Both suites re-run by me: **evals 32 files,
902/902; contracts 61/61** — matching the claimed counts. All findings below are from code
inspection and constructed attack scenarios, not from reading the tests.

---

## 1. H's implementation — verdict: **FIX (two named gaps; everything else held under attack)**

### What held

- **omitEnv is correctly ordered and complete at its one assembly point.**
  `childEnvironment` overlays `spec.env` onto a COPY of the parent env and deletes
  `omitEnv` names AFTER the overlay (node-host.ts 230–237) — so even a key injected via
  `spec.env` is stripped; the parent env is untouched; both paid sessions pass the strip
  (claude-code.ts 267, evaluator.ts 245).
- **No `.env.benchmark.local` child leak.** The env file is loaded into the HARNESS
  process; children inherit the stripped copy. The child's cwd is the checkout
  (`cwd: checkout.path`, pipeline.ts 321) — a third-party repo tree that contains no
  harness env file, and the CLI does not read that filename. The residual key channel is
  user-level `~/.claude` settings (`apiKeyHelper`) — see GAP-1.
- **A subscription run cannot book invoiced dollars in the ledger, and a violated run is
  settled conservatively.** Reservation is `maxExposureUsd: 0` with `invoiceFree: true`
  ONLY under the subscription flag (benchmark-run.ts 364–368); on a detected route
  violation the settle books the rate-card actual as REAL spend
  (`invoiceFreeSettle = subscriptionBilling && !routeViolated`, 446/457) — the failure
  direction charges the budget, never the reverse. Aggregate caps see $0 for clean
  subscription runs; run-count quota consumption is unchanged.
- **Probe spoofing dead-ends at a loud $0 failure.** A false-positive probe (e.g.
  `loggedIn: true` derived from an env key with no claude.ai login) leads to a stripped
  child dying an auth-shaped death, which is caught by `AUTH_FAILURE_PATTERN` and recorded
  as a named failure — no spend, no silent reroute. PII: the probe keeps only
  `loggedIn`/`authMethod`/`subscriptionType`, length-sliced; email/org have no field.
- **api_credits is byte-identical** — every subscription branch is gated on
  `subscriptionRoute`/`subscriptionBilling`; absent the flag, no probe, no strip, no
  billingRoute block, same costDetail. Asserted by test and confirmed by code path.
- **Violations do block measurement** — `envelopeBlockers` refuses any envelope whose
  `billingRoute.violations` is non-empty (agent-run.ts 1237–1239).

### GAP-1 (FIX, pre-launch): route-violation detection is an exact-match blacklist

pipeline.ts 438 and 688 flag a violation only when the session's init event reports
`apiKeySource === "ANTHROPIC_API_KEY"`. Constructed bypass: an `apiKeyHelper` in the
user's `~/.claude/settings.json`, an `ANTHROPIC_AUTH_TOKEN`-style bearer variable (NOT in
`omitEnv`), or any future/differently-spelled source string — the child bills a
non-subscription route, the init event reports a source that fails the equality test, no
violation fires, and the run settles invoice-free with $0 booked while API credits were
actually spent. The observed source IS recorded (`observedApiKeySources`) but nothing
checks it. **Fix: invert to a fail-closed allowlist** — under `claude_subscription`, any
`apiKeySource` other than the CLI's known subscription/login spelling (including
absent-but-unknown values) is a violation — and extend `omitEnv` to the bearer-token
family. The two-sided-proof DESIGN is right; the second side currently tests one spelling.

### GAP-2 (FIX, before any subscription row approaches the corpus): notional cost is
invisible to the corpus builder

The pipeline writes the notional figure into `outcome.actualAiCostUsd` with
`costDetail.costBasis: "subscription_notional"` (pipeline.ts 1179–1183) — correct on the
record. But `calibration-corpus.ts` maps `implementationCostUsd: r.outcome.actualAiCostUsd`
(line 272) and contains **no reference to costBasis or billingRoute at all** — a clean
subscription record fed to the builder enters the corpus with notional dollars labeled as
`implementationCostUsd`, indistinguishable from invoiced, polluting the price-identity
anchors. D's own protocol (§3: "implementationCostUsd must be absent/null … a fabricated
$0 is a FAIL") is currently protocol-only, enforced by no code. **Fix: the builder must
read `costBasis`, null the USD column for `subscription_notional` rows (quota units to a
separate field), and assert `billingRoute.violations` is absent — defense in depth beneath
the envelope blocker.** Today this is latent (corpus v3 has no subscription rows and the
gate quarantines them), but the gate is a document, not a gate in code.

Minor (non-blocking): `benchmark-assess`/comparison read the same `actualAiCostUsd` —
after GAP-2's fix, label any cost-accuracy line computed from a notional figure as
notional in the printed output.

## 2. D's comparability protocol — verdict: **FIX (three small items; core design sound)**

- **Bands honestly derived, arithmetic verified.** Every §4 band recomputes from the
  stated formula and measured spreads (tokens exp(2·0.20·√(2/3)) = 1.386 → [0.72, 1.39] ✓;
  ctx/request 1.14 ✓; output/turn 1.16 ✓; latency X = e^0.196 = 1.22 ✓). The power
  statement is honest and in the right direction: 3-vs-3 medians detect only ~1.3–1.5×
  shifts (~2× on N), stated as BY DESIGN with the sentinel as the continuing watchdog.
  One nit: the N band's integer form [6, 11] rounds OUTWARD (8×1.34 = 10.7 → 11 admits a
  ratio above the band). Round inward to [6, 10] or state the outward rounding.
- **Two-layer abort is sound.** Exact-gate failures are deterministic mechanics — c1-only
  first exposure with STOP on §3 failure spends nothing on replicating a broken adapter;
  the §4/§6 verdict computed ONCE after c3 (by me, per §6) prevents favorable stopping.
  Abort rules 3–5 carry the Experiment-4 no-auto-respend precedent. Sound.
- **Evaluator on api_credits is the right control** — it holds the verifier constant so
  exactly one variable (implementation billing) differs; putting the evaluator on
  subscription would confound the §4 references, whose evaluator context differs. **But
  the zero-invoice claim must then be stated honestly: FIX — add the explicit line
  "this gate invoices ~$1.7–2.2 (3 evaluator sessions at the observed $0.57–0.72), under
  [named authorization entry + cap]".** An invoiced dollar without a cap line is exactly
  what this program's governance forbids, however small.
- **Pooling pre-commitment is adequate** — §6 is verbatim, threshold-complete (counts,
  2×-band-width escalation, model-id override), and assigns the verdict to a reviewer who
  did not design the protocol. One hole: §1's fallback ("if the subscription surface
  cannot host the split, both streams go on subscription … stated in the record") silently
  changes the design AND the §4 references' comparability. FIX: that fallback requires
  re-approval of the affected bands, not a note in the record.

## 3. X's E4 redesign — verdict: **FIX (three named; design logic is strong)**

- **Quota governance is currently intention, not mechanism.** Verified mechanical today:
  per-batch `--max-live-runs`, per-run wall-clock timeouts, run-count quota via
  `consumePaidRunAuthorization` (so the **hard cap 80 IS enforceable — but only if the
  subscription authorization entry is created with `maxLiveExecutions: 80`**; the doc
  proposes, no entry exists yet). NOT mechanical anywhere: the 45M tokens/day ceiling and
  one-batch/day rule — no code reads the ledger's `tokensConsumed` at preflight. FIX:
  either add a preflight daily-quota check (the ledger already records tokensConsumed at
  settle, so this is cheap) or relabel §6.1 from "governance" to "operator procedure" in
  the owner deliverable. The throttle-stop rule has real telemetry to key on
  (`throttleEvents` is first-class) but the STOP is likewise procedural.
- **Evaluator subsampling: the audited-escalation defense has one leak — close it with
  the proxy.** X's bias-direction analysis is correct and adversarially useful (gaming
  deflates tokens/behaviour, flattening the curve exactly where superlinearity detection
  matters). The leak: escalation triggers only when an AUDITED rep fails; a cell whose
  audited rep passes by luck admits its unaudited siblings unexamined. The deterministic
  proxy (assertion count, behaviour references) already runs on every run — **FIX: make a
  proxy anomaly (low tokens/behaviour, assertion-count outlier) an escalation trigger
  equal to an audit failure**, not a recorded number. With that, the remaining exposure is
  gaming subtle enough to pass deterministic checks + proxy on unaudited runs only — an
  acceptable residual for block B given blocks C/D and anchors stay at 100% audit.
- **Failure probes comply with the no-frozen-science-change rule.** Hardness lives in
  frozen CONTENT (adversarial acceptance suite, verified passing against a reference
  implementation pre-freeze — the task-possibility proof); mechanics, gate, and recording
  are unchanged; failures are first-class with partial usage; the e2-i2 dependency is
  correctly declared BLOCKING. New cells = new preregistration is the right frame; nothing
  reopens closed records.
- **Band inconsistency between documents (FIX):** X §5 quarantines subscription rows
  unless paired anchor medians sit within ×/÷1.25 (tokens AND requests); D's gate §4/§6
  pools at ×/÷1.39 (tokens) with a structured verdict rule. Two preregistered bands for
  the same admission question invite post-hoc selection. Name the governing rule once: D's
  §6 governs corpus admission; X's 1.25 anchor band governs per-regime-version
  REVERIFICATION only — or reconcile the numbers.
- Arithmetic spot-checks pass (block totals reproduce from level×reps×tok/req; 69 runs /
  ~305M consistent; ~$7 anchor invoice plausible — that invoiced line also needs its
  authorization entry in the owner deliverable).

## Verdict summary

| Item | Verdict | Blocking fixes |
|---|---|---|
| H implementation | **FIX** | GAP-1 fail-closed apiKeySource allowlist + bearer-token strip; GAP-2 corpus-builder costBasis handling |
| D comparability protocol | **FIX** | state the ~$2 evaluator invoice + its cap entry; inward-round or justify the N band; no-split fallback requires re-approval |
| X E4 redesign | **FIX** | instantiate cap-80 as `maxLiveExecutions: 80` + mechanical (or relabeled) daily quota; proxy-anomaly escalation; reconcile the 1.25/1.39 band conflict |

No ESCALATE: nothing here can spend before the comparability gate, the two H gaps are
pre-launch code fixes with tests to match, and the two small invoiced lines (~$2 gate,
~$7 anchors) belong in the owner's 12-item gate deliverable as explicit cap entries. The
architecture of all three pieces is right; the failures found are all of the same species
this loop keeps finding — a correct design whose enforcement is one string comparison, one
missing schema field, or one un-instantiated counter short of being mechanical.
