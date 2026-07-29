# Performance and Motion Review — ARCHITECT (08-performance-motion)

Simulated expert review — produced by an AI agent (Claude) role-playing this persona against the running applications on 2026-07-29. Not real user research; no real users were observed.

## Method

All measurements were taken against the RUNNING apps (marketing http://localhost:3001, client http://localhost:3000) with Playwright + headless Chromium and CDP. Both are **Next.js dev servers** (unminified, on-demand compilation); every route was warmed before measurement, and all numbers below are warm-state unless labeled otherwise. Dev-mode inflation is called out per finding.

- Viewport 1440x900, light scheme (plus one `prefers-reduced-motion: reduce` session).
- CPU throttling via CDP `Emulation.setCPUThrottlingRate` at 4x for "ordinary laptop" simulation.
- FPS measured by requestAnimationFrame gap sampling in-page; layout shift and long tasks via `PerformanceObserver` (`layout-shift`, `longtask`, buffered); page-code rAF activity measured by wrapping `window.requestAnimationFrame` in an init script and counting calls/sec (my own sampler used the saved native reference so it does not pollute the count).
- Interaction latency measured click-to-render with in-page markers and a `MutationObserver` on the submit button (a first protocol-level poll gave a false negative; the MutationObserver run supersedes it).
- Nav latency: 6 repeated trials per route, medians reported (single-shot numbers on this dev server were noisy; another audit session appeared to be creating analyses concurrently during part of my window).
- Videos recorded to `evidence/before/videos/`: `08-performance-motion--marketing-hero-absorption-flow.webm`, `08-performance-motion--sample-analysis-staged-loading.webm`.
- Scripts: scratchpad `08pm-01` … `08pm-10` (warmup, hero, hero video, sample staged, sample video, client nav/CLS, nav trials, recompute, pending detection, misc sweep). Raw JSON results saved alongside.

### Headline numbers (all warm, dev servers)

| Measurement | Result |
|---|---|
| Marketing warm load (all 6 routes) | ~0.5–1.4 s wall, no console errors, no failed requests |
| Home hero FPS @1x | 60.0 avg, worst frame 16.8 ms, 0 frames >33 ms in 5 s |
| Home hero FPS @4x CPU | 38.6 avg, p95 frame 50 ms, worst 116.7 ms, 20/193 frames >33 ms |
| Hero rAF calls/sec: visible / scrolled offscreen / hidden tab | 60 / **0** / **0** (resumes 60 on return) |
| Reduced motion: hero rAF calls/sec | 0 (static frame rendered) |
| Home CLS on load | 0.0005 |
| /sample-analysis staged run, click → result | 7.94 s (@1x), 8.06 s (@4x) |
| Staged run FPS @1x / @4x | 59.5 / 59.5 avg |
| Staged run CLS per run | 0.0345 (repeated ~0.002–0.006 shifts every ~0.9 s) |
| Skip → result latency | 58 ms; reduced-motion click → result 141 ms |
| Client warm soft-nav medians (6 trials) | analyses 393 ms, reports 299 ms, dashboard 932 ms |
| Client CLS (dashboard, capacity, context, reports, usage) | 0.0 on all; analyses list 0.0232 |
| Recompute (what-if) click → new analysis rendered | 3.51 s @1x, 6.64 s @4x; pending spinner shown at **49 ms** |
| Scroll FPS @4x CPU | /product 59.8; analysis detail 59.5; home (hero visible) 55.8 |
| JS heap after home + interactions | 11.8 MB |
| Console across all routes | only React DevTools info line; failed requests only benign `_rsc` prefetch aborts during soft-nav |

### What is genuinely good (do not regress)

- **The hero is a model of motion hygiene.** Canvas rAF loop pauses at 0 calls/sec when scrolled offscreen and on hidden tabs (IntersectionObserver + visibilitychange, `absorption-flow.tsx:367-375`), resumes cleanly, renders a static seeded frame under `prefers-reduced-motion` (`08-performance-motion--hero-reduced-motion.png`), and carries a narrating `aria-label`. The motion also *communicates* — the queue-before-the-review-gate scene is the product's core claim, animated (`08-performance-motion--marketing-hero-absorption-flow.webm`).
- **Layout stability is excellent almost everywhere.** CLS ≈ 0 on every marketing route at load and on 5 of 6 measured client routes.
- **Interaction feedback is immediate**: recompute shows a disabled + spinner state 49 ms after submit; Skip resolves in 58 ms; the client's `NavigationProgress` bar covers dev-compile navigation waits.

## Findings

---

### 08-performance-motion-01 — Hero animation drops to ~39 fps under 4x CPU throttle
- **Severity:** moderate · **Confidence:** high (measurement) / medium (production relevance) · **App:** marketing
- **Affected user task:** First impression of the landing page on an ordinary laptop.
- **OBSERVED:** With CDP 4x CPU throttle on the warm homepage, rAF sampling over 5 s: avg 38.6 fps, p95 frame 50 ms, worst frame 116.7 ms, 20 of 193 frames >33.4 ms (`08pm-hero-results.json`). Long tasks of 55–109 ms clustered in the throttled window. At 1x the same scene is a flat 60 fps (worst 16.8 ms). Scrolling the home page at 4x with the hero partially visible: 55.8 avg fps with 8 frames >33 ms. The draw loop repaints the full scene each frame, including a full-canvas radial gradient and linear wash rebuilt every call (`absorption-flow.tsx:116-152`).
- **INTERPRETATION:** On low-end hardware the flagship animation will visibly stutter, which undercuts a page whose message is "we understand capacity." Dev-mode unminified React inflates script cost, so the absolute number needs production verification — but gradient construction/painting per frame is real work independent of minification.
- **Recommendation:** Verify on a production build; if still <50 fps at 4x, cache the static layers (channels, chevrons, gate slab, wash) to an offscreen canvas and redraw only packets + pulse glow per frame.

---

### 08-performance-motion-02 — Staged "planning" sequence costs ~8 s and performs computation theater over fixed data
- **Severity:** moderate · **Confidence:** medium · **App:** marketing
- **Affected user task:** Evaluating the product via /sample-analysis (the primary CTA target from the hero).
- **OBSERVED:** Click "Plan the quarter" → result took 7.94 s (@1x) and 8.06 s (@4x) (`08pm-sample-results.json`; video `08-performance-motion--sample-analysis-staged-loading.webm`). The rows' progress bars ease toward a 94% cap with a sinusoidal wobble explicitly added so "rows feel alive and asynchronous" (`sample-demo.tsx:204-212`) while the underlying data is a fixed constant (`sample-analysis.ts`), which the page does label ("Illustrative sample — fixed data", visible in `08-performance-motion--sample-staged-running.png`). Skip resolves in 58 ms; reduced-motion users bypass to the result in 141 ms.
- **INTERPRETATION:** The staging successfully narrates the methodology's steps (backlog → profiling → capacity → scenarios → constraints → ranking), which has comprehension value, and the honesty label plus Skip keep it defensible. But ~8 s is long for a repeat visitor or a skeptical evaluator, and simulated progress wobble on precomputed data sits close to the line the product otherwise draws sharply (deterministic, honest). This is theater, clearly labeled — I weight duration over honesty here.
- **Recommendation:** Cut total duration to ~3.5–4.5 s (shorter STAGE_MS/STAGGER_MS), keep Skip where it is, and consider steady (non-wobbling) progress fills — the stage labels, not the wobble, carry the comprehension value.

---

### 08-performance-motion-03 — Rows below the active stage bounce during the staged run (repeated small layout shifts)
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Watching the sample analysis run.
- **OBSERVED:** CLS of 0.0345 per staged run, arriving as ~12 discrete shifts of 0.001–0.006 roughly every 0.9 s for the whole run, at both 1x and 4x (`08pm-sample-results.json`, `finalCls.entries`). Cause: the one-line detail paragraph is inserted only while a row is `running` and removed when it finishes (`sample-demo.tsx:117-121`), so every state change moves all rows below by one line height.
- **INTERPRETATION:** Total CLS stays under the 0.1 "good" threshold, but the visible effect is the whole stack breathing up and down ~6 times per run — jitter that competes with the progress narrative rather than supporting it.
- **Recommendation:** Reserve the detail line's height in every row state (render it with `visibility: hidden`/fixed min-height when not running) so row positions are constant for the entire sequence.

---

### 08-performance-motion-04 — What-if recompute takes 3.5 s (1x) / 6.6 s (4x) while marketing says plans "recompute instantly"
- **Severity:** moderate · **Confidence:** medium (dev-server caveat) · **App:** both
- **Affected user task:** Iterating on assumptions (the product's core loop); trusting marketing claims.
- **OBSERVED:** On a warm analysis detail page, filling `reviewerCapacityMultiplier` and submitting Recompute took 3,511 ms (@1x) and 6,641 ms (@4x) from click to the new analysis page being rendered (`08pm-recompute.json`; `08-performance-motion--recompute-pending.png`, `--recompute-result.png`). Pending spinner + disabled state appeared 49 ms after submit (MutationObserver log, `08pm-09-pending.js`). The marketing homepage states plans "…recompute[s] instantly when an assumption changes" (`apps/marketing/src/app/page.tsx:145-148`).
- **INTERPRETATION:** The feedback design is right (instant spinner), but 3.5 s warm — dominated by the server action, redirect, and full server-rendered page of the *new* analysis — is not "instantly," and at 4x it is a 6.6 s pause in the product's tightest loop. Dev mode (uncompiled RSC render, no minification) inflates this materially, so this is flagged for production verification rather than asserted as a production defect. The claim/behavior gap matters to this product's honesty-first positioning.
- **Recommendation:** Measure on a production build. If the loop stays >1.5 s, either stream the new analysis view or soften the marketing copy ("recomputes in seconds") so the observed product matches the sentence.

---

### 08-performance-motion-05 — Dashboard is the slowest warm navigation in the client (median 932 ms)
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Affected user task:** Returning to the home surface between planning tasks.
- **OBSERVED:** Six-trial warm soft-nav medians: /planning/analyses 393 ms (min 138), /planning/reports 299 ms (min 107), /dashboard 932 ms (min 694, max 1,416) (`08pm-navtrials.json`). A 186 ms long task accompanies dashboard render. CLS 0.
- **INTERPRETATION:** 0.9 s median is a noticeable-but-tolerable pause, and it is consistent (min 694 ms), so it looks like server-side data-fetch cost rather than jitter. Dev-mode inflation applies; the *relative* gap vs sibling routes (2–3x) is the signal worth keeping an eye on.
- **Recommendation:** Verify on production; if the gap persists, cache or parallelize the dashboard's data fetches (it aggregates analyses, capacity, and context summaries).

---

### 08-performance-motion-06 — Occasional multi-second warm-load outliers on the dev server (/planning/reports once 16.5 s)
- **Severity:** minor · **Confidence:** low · **App:** client
- **Affected user task:** Any client navigation.
- **OBSERVED:** During the full-route warm sweep, one /planning/reports warm reload took 16.5 s wall (TTFB 820 ms) and one /dashboard warm reload 6.2 s (`08pm-warmup-results.json`). Five dedicated repeats of /planning/reports immediately after: TTFB 134–466 ms, load 0.95–1.39 s (`08pm-misc.json`).
- **INTERPRETATION:** The outliers did not reproduce under controlled repeats, and another audit session was actively hitting the same dev server during my sweep; this is most plausibly dev recompilation or measurement-window contention, not a product defect. Recorded so the synthesis does not double-count someone else's identical outlier as systemic.
- **Recommendation:** No product action from this evidence alone; re-run route timings on an idle production build before treating any multi-second warm load as real.

---

### 08-performance-motion-07 — Headline gradient animation paints continuously and never idles
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Reading the hero; battery/CPU on long-open tabs.
- **OBSERVED:** The word "absorb" animates `background-position` in an infinite ~13 s loop (`animated-gradient-text.tsx:29`, `globals.css:87-91`). With the page scrolled to the bottom, `document.getAnimations()` still reports it `running` (`08pm-hero-results.json`, `animationsWhileOffscreen`) — unlike the canvas hero, it has no visibility gating. Measured cost while visible is within budget (60 fps @1x).
- **INTERPRETATION:** `background-position` is a paint-triggering property, so the visible hero repaints a text-sized region every frame indefinitely; offscreen the browser skips painting, so real waste is small. This is polish, not a problem today — worth fixing only because the hero canvas sets a higher standard on the same screen.
- **Recommendation:** Pause the animation offscreen (`animation-play-state` via the same IntersectionObserver pattern) or reimplement with a compositor-friendly transform on a gradient pseudo-element; also honor `prefers-reduced-motion` for this element (the canvas does; the gradient text does not).

---

### 08-performance-motion-08 — /planning/analyses is the only client route with nonzero load CLS
- **Severity:** minor · **Confidence:** medium · **App:** client
- **Affected user task:** Scanning the analyses list.
- **OBSERVED:** Warm reload CLS: 0.0232 on /planning/analyses; 0.0 on dashboard, capacity, context, reports, usage (`08pm-misc.json`). Navigating list → detail adds a further 0.0126 (`08pm-client-results.json`).
- **INTERPRETATION:** Well inside the "good" band and I could not attribute it to a single element with confidence; listed mainly because it is the one deviation from an otherwise perfectly stable client.
- **Recommendation:** Optional: trace the shifting node (font swap or badge hydration are the usual suspects) and reserve its space.

---

### 08-performance-motion-09 — Dormant animated grid component in source has none of the hero's safeguards
- **Severity:** minor · **Confidence:** high (source fact; not user-visible today) · **App:** marketing
- **Affected user task:** None currently — the component is not mounted on any route I visited.
- **OBSERVED:** `interactive-grid-pattern.tsx` (not imported by any page; only `absorption-flow` and `animated-gradient-text` are used on `/`, `page.tsx:2-8`) drives ~500 SVG cells with self-rescheduling `setTimeout` chains and per-flash React state updates (lines 185-241), with no IntersectionObserver, no visibilitychange handling, and no reduced-motion path.
- **INTERPRETATION:** Zero runtime cost today. Flagged only as a landmine: if a future page remounts it, it would run timers and re-render an SVG continuously regardless of visibility — exactly what the hero was carefully built not to do.
- **Recommendation:** Delete it, or bring it up to the hero's pause/reduced-motion standard before any reuse.

---

## Journeys tested

1. Marketing warm sweep: /, /product, /sample-analysis, /request-demo, /safety, /legal (3 loads each; console + network capture).
2. Home hero: FPS @1x and @4x, scroll-offscreen pause, hidden-tab pause (simulated), resume, reduced-motion static frame, 10 s video.
3. /sample-analysis: full staged run @1x and @4x (video), Replay, Skip, reduced-motion bypass, CLS during run and result reveal.
4. Client (manager@acme.test): login → dashboard → soft-nav loops (analyses/reports/dashboard/capacity/context, 6 trials for medians) @1x and @4x.
5. Analyses list → analysis detail → Recompute with overrides (reviewerCapacityMultiplier) @1x and @4x, pending-state timing, resulting new analysis page.
6. Long-page scroll @4x CPU: /product, home (hero visible), analysis detail (6,721 px document).

## Limitations / uncertainty

- **Dev servers throughout.** Unminified bundles, on-demand compilation, RSC dev rendering: absolute latencies (especially findings 04, 05, 06) are upper bounds and MUST be re-verified on a production build before prioritization. I warmed every route and report warm numbers, but dev-mode background recompiles can still intrude.
- **Shared environment.** At least one other audit session was creating analyses on the same server during part of my window; I countered with repeated trials and medians, but single-shot outliers (finding 06) are low-confidence by construction.
- **Hidden-tab test is simulated** (overriding `document.hidden` + dispatching `visibilitychange`), which exercises the app's handler but not the browser's own background-tab throttling.
- Headless Chromium on a developer workstation with CDP 4x throttle approximates, but is not, an ordinary laptop (no thermal effects, different GPU path). GPU-side cost was not directly profiled.
- INP was not properly measured (needs a distribution of real interactions); I used pending-feedback latency, rAF gaps, and long-task counts as proxies.
- I did not click "Load demo project" (demo data already seeded), so first-seed latency is unmeasured.
- Dark mode was not separately performance-profiled (theme affects palette only; draw cost should be identical).

## Disagreement-risk notes

- **Finding 02**: another reviewer may score the 8 s simulated computation as *major* (honesty-adjacent theater) or defend it entirely as effective storytelling with correct labeling. My "moderate" leans on the explicit "fixed data" label, the 58 ms Skip, and the reduced-motion bypass.
- **Finding 04**: a content-accuracy reviewer may rate the "recomputes instantly" gap as *major* credibility harm; I held at moderate because dev-mode inflation means the production gap is unproven — the copy claim and the 49 ms feedback design are both facts, the true production latency is not yet one.
- **Finding 01**: a production build could erase the 4x-throttle jank entirely; reviewers testing only at 1x will reasonably report the hero as flawless.
- **Finding 09** is source-anchored, not observed in the running UI; reviewers scoped strictly to the rendered product may exclude it.
- Conversely, reviewers without instrumentation may report the hero as a CPU risk by analogy with typical hero animations; my measurements say the opposite (0 rAF calls/sec offscreen/hidden) — that disagreement should resolve in favor of the numbers.
