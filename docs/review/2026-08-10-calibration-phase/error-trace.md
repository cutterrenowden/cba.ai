# Error trace draft (task-level chain, from the 11 valid runs)

Forecast chain per task (frozen, verified bit-exact in the audit):
effort E → AI-assigned effort E_AI → agent-hours H = E_AI × 2.0
→ loops L = H × 8/hour → per-loop P = 6k×1.456 + 67k×1.12 + 10k×1.456 + 2.5k×1.456 = 101,957
→ tokens T = H × 8 × P (= H × 815,656) → cost C = category-priced T.
Calendar duration D = plannedDurationDays (separate input; ×24 to hours).

Measured (11 valid runs; confirmatory scope = 9):
- H_actual 0.019–0.056h (67–200s): ratio 72–231x OVER.
- Requests 8–18 vs L 16–64: count over ~2–5x (definitional caveat).
- Tokens/request 52–67k vs P 102k: ~1.7x over — the WORK chain is nearly right.
- Composition: ~2 uncached-input tokens/request measured vs 23% of P billed
  at input rate — the recurring fresh-input+tool term is FALSIFIED under the
  cache-first harness (content enters cache once, re-read thereafter).
- Burn B = T/H: 13.2–33.4M/h vs 0.816M/h: 16–41x UNDER.
- T: 3.3–12.8x OVER. C: 9.6–24x OVER (composition adds ~2.8x on top of T).

DIRECTLY FALSIFIED: agentHoursPerEffortHour=2.0 (and the 1h/item floor) as
an agent OPERATING-TIME anchor (11/11); BURN_CEIL 5M/h (11/11);
the recurring fresh-input/tool composition under always-on caching (11/11);
loopsPerHour=8 as a TIME rate (measured request rate 200–500/h).

WEAKLY CONSTRAINED / NOT TOUCHED: cachedRead/loop 67k (measured 52–67k —
close, one repo); output/loop ~3.6k after multipliers (measured 0.4–1.7k);
retry×review multipliers (never exercised: tests_only, zero review loops);
repository-size mapping (one repo); everything in layers D/E/F.

COMPENSATION STRUCTURE (the load-bearing finding):
T = H × B where both factors carry the SAME wrong time anchor in opposite
directions: H is anchored ~100–200x too high; B is anchored ~16–41x too
low (because loops/HOUR is time-anchored at 8 while agents complete
150–500 requests/hour). The residual net error on T (~5x median) is the
WORK-chain overshoot (loop count ~2–5x × per-loop ~1.7x), not the time
error. Consequences:
- Correcting H alone (÷~100) collapses T ~100x → tokens ~20x UNDER.
- Correcting B alone (×~20) inflates T → ~100x OVER.
- Any single-term "fix" exposes the compensating error. A defensible change
  must either fix the SHARED time anchor once (both terms re-derived), or
  restructure so tokens do not route through time at all.
- Size scaling sharpens this: measured T is ~flat in authored size while
  the chain scales T linearly with E (S2, contingent); measured TIME scales
  ~linearly with content (S1 stable). So the time-anchored chain has the
  right SHAPE for time and the wrong SHAPE for tokens — under a cache-first
  harness tokens ≈ requests × context + output, with requests ~flat.

REUSE ACROSS OUTPUTS (to be confirmed by the layer survey): where else H
feeds (scheduling capacity? cost of human time? phase spans?), whether D
consumes execution time anywhere, and whether cost has any calendar-bound
term. The safety question is which downstream outputs would move if H/B
were re-anchored.
