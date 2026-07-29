# Performance and Motion Review — Verification Cycle 1 (08-performance-motion)

Simulated expert re-review (verification cycle 1) — AI agent (Claude) role-playing this persona against the running applications on 2026-07-29, after the cycle-1 implementation. Not real user research.

## Method

Same instrumentation as the first pass, re-run independently against the RUNNING dev servers (marketing http://localhost:3001, client http://localhost:3000): Playwright + headless Chromium + CDP, viewport 1440x900 light (plus one `prefers-reduced-motion: reduce` session), CDP `Emulation.setCPUThrottlingRate` 4x for throttled runs, rAF-gap FPS sampling, `PerformanceObserver` for `layout-shift` (with source attribution this cycle) and `longtask`, wrapped `window.requestAnimationFrame` for page-code rAF counting and per-callback execution timing. All routes warmed before measurement; warm numbers unless labeled. Scripts: scratchpad `08pm-v01*`–`08pm-v08*` with raw JSON alongside (`08pm-v-*.json`). Source consulted read-only to confirm observations (cited as file:line); `git diff ead6859 HEAD` used to establish exactly what changed in the hero since my before-measurements.

**Environment caveat that shaped this cycle:** the client dev server was in a degraded phase at the start of my window (first `/login` load 41 s; `networkidle` not settling for 13–23 s; `[Fast Refresh] rebuilding` lines mid-sweep), and 4x-throttled FPS on this machine proved bimodal across sessions (details under finding 01). I countered with repeated trials, in-page callback-cost timing, and control experiments (trivial rAF loop @4x = 60 fps; staged-run re-runs), and I only assert regressions that survive those controls.

Evidence: screenshots in `evidence/after/08-performance-motion--*.png`; videos `evidence/after/videos/08-performance-motion--marketing-hero-with-pause-toggle.webm` (includes the pause/play control being exercised) and `--sample-analysis-staged-loading.webm`.

### Headline numbers, before → after (all warm, dev servers)

| Measurement | Before | After |
|---|---|---|
| Marketing warm load (6 routes) | ~0.5–1.4 s | ~1.1–3.4 s (machine busier; no console errors, no failed requests) |
| Hero FPS @1x | 60.0, worst 16.8 ms | 60.0, worst 16.8 ms (three repeats, twice) |
| Hero FPS @4x | 38.6 avg, p95 50 ms | 34.0–48.3 avg across stable-phase runs (p95 33–67 ms); 14–20 during one contended phase — see 01 |
| Hero rAF/sec visible / offscreen / hidden | 60 / 0 / 0 | 60 / 0 / 0, resumes 60.5 |
| NEW pause control | n/a | Pause → rAF 0/sec, gradient `paused`; Play → rAF 60.5/sec, gradient `running` |
| Gradient text offscreen | `running` (never idled) | `paused` (IntersectionObserver), resumes on return |
| Gradient text reduced-motion | running | removed entirely (`getAnimations()` = []) |
| Home load CLS | 0.0005 | 0.0066 (single shift: hero container when the motion toggle mounts — new finding 11) |
| Staged run click → result | 7.94 s @1x / 8.06 s @4x | 7.97 s @1x / 8.44 s @4x |
| Staged run FPS | 59.5 @1x / 59.5 @4x | 59.8 @1x / 56.3–59.2 @4x (one 29.2 reading disproved by re-runs) |
| Staged run CLS per run | 0.0345 (~12 shifts) | **0.0001**; row-top drift 0.0 px across 31 samples × 6 rows, @1x and @4x |
| Skip → result / reduced-motion click → result | 58 ms / 141 ms | 86 ms / 177 ms |
| Client warm soft-nav medians | analyses 393, reports 299, dashboard 932 ms | analyses 964, reports 452, **dashboard 420 ms** |
| Client warm-load CLS | 0 everywhere except analyses 0.0232 | 0 on dashboard/capacity/context/reports/usage; analyses 0.0205; **analysis detail 0.0544 (new)** |
| Recompute click → new analysis | 3.51 s @1x / 6.64 s @4x | 3.23 s @1x / 3.21 s @4x |
| Recompute pending feedback | 49 ms (disabled+spinner) | 11–38 ms + live region "Recomputing — creating a new analysis version…"; arrival focuses `#recomputed` + announces "Analysis updated — recomputed version loaded." |
| Scroll FPS @4x | detail 59.5; home 55.8 | detail 58.0 (7,279 px doc); home 50.3; capacity 60.0; context 59.5 |
| JS heap after home | 11.8 MB | 13.5 MB |
| Console / failed requests | clean | clean (only dev `[Fast Refresh]` lines during one sweep) |

## Disposition of prior findings

### 08-performance-motion-01 — Hero ~39 fps under 4x CPU throttle → **UNCHANGED**
- **Fresh evidence:** The draw loop is byte-identical to what I measured before — `git diff ead6859 HEAD -- absorption-flow.tsx` adds only pause-control gating outside the frame loop (start/stop guards, MutationObserver filter) and an aria-label character change. Today's @4x readings were bimodal: 19.5/14.3/20.1/16.5 fps in an early contended phase (frames quantized at exactly 100 ms), then 48.3 and 38.3/34.0/44.1 in later stable-phase runs (`08pm-v-hero-4x-repeats.json`) — the stable-phase numbers bracket my before-number (38.6). Controls: the hero's own rAF callback costs 0.27 ms @1x / 1.9 ms @4x (`08pm-v-hero-cost.json` — the frame cost is raster, not page JS); a trivial rAF loop on /legal runs 60 fps @4x; @1x the hero is a flat 60 in every run. Isolation @4x: canvas-only 41.1 fps, gradient-text-only 59.8 fps — the canvas raster dominates.
- **Judgment:** No code regression (identical source, matching stable-phase numbers), but also no improvement: the recommendation (cache static layers offscreen, redraw only packets/pulse) was not implemented, and every one of eight @4x runs stayed below 50 fps. Still moderate; still needs production verification. The new pause control at least gives affected users an escape hatch it did not have before.

### 08-performance-motion-02 — Staged "planning" sequence ~8 s of computation theater → **UNCHANGED**
- **Fresh evidence:** Click → result 7,966 ms @1x, 8,441 ms @4x (`08pm-v-sample-results.json`; video `--sample-analysis-staged-loading.webm`). The implementation changed the staging from sequential to overlapping rows (`sample-demo.tsx:28-31`: STAGGER_MS 950 × 5 + STAGE_MS 2600 + HOLD 450 ≈ 7.8 s window — same total as before), and the sinusoidal wobble on precomputed data is still there (`sample-demo.tsx:230`). Skip resolves in 86 ms; reduced-motion bypass 177 ms; the "Illustrative sample — fixed data" label is retained (`--sample-staged-running.png`).
- **Judgment:** The duration recommendation (~3.5–4.5 s) was not taken and the wobble persists; the honesty guardrails (label, Skip, reduced-motion bypass) also persist. Moderate, unchanged on its merits.

### 08-performance-motion-03 — Rows bounce during the staged run → **RESOLVED**
- **Fresh evidence:** CLS per staged run collapsed 0.0345 → 0.0001 (@1x) / 0.0001 (@4x); direct geometry sampling of all six stage rows every 250 ms for the whole run measured **0.0 px drift** on every row at both 1x and 4x (`08pm-v-sample-results.json`, `geometry.perRow`). Cause fixed exactly as recommended: the detail line is now always rendered and toggled with `visible`/`invisible` so its height is reserved (`sample-demo.tsx:117-125`). The remaining layout-shift entries during the run all have value 0.000x rounding to 0.
- **Judgment:** Definitively fixed; the run is now geometrically rock-stable on camera.

### 08-performance-motion-04 — Recompute 3.5 s while marketing says "recompute instantly" → **RESOLVED**
- **Fresh evidence:** The copy no longer says "instantly": the homepage now reads "recomputes **in seconds** when an assumption changes" (`apps/marketing/src/app/page.tsx:167-168`), with matching "in seconds" phrasing in `workflow-steps.tsx:16` and `lib/use-cases.ts:18`. Measured warm recompute: 3,231 ms @1x and 3,207 ms @4x click → new analysis rendered (`08pm-v-recompute.json`) — "in seconds" is now an honest description at observed latencies, and the @4x number improved markedly (6,641 → 3,207 ms). Feedback also improved: pending state + polite live region within 11–38 ms of click; on arrival, focus lands on the `#recomputed` lineage region, a polite announcement fires, and the `?recomputed=1` marker is cleaned from the URL (verified in the @4x run; the @1x arrival probe ran pre-hydration and is superseded by the @4x observation; `RecomputeArrival.tsx:17-27`).
- **Judgment:** The claim/behavior gap this finding was about is closed. Production verification of absolute latency remains worthwhile but no longer gates honesty.

### 08-performance-motion-05 — Dashboard slowest warm navigation (median 932 ms) → **RESOLVED**
- **Fresh evidence:** Six-trial warm soft-nav medians: dashboard **420 ms** (min 382, one 948 outlier) vs before 932 ms (min 694); reports 452 ms; analyses 964 ms (`08pm-v-client-results.json`). The dashboard is no longer the outlier — it is now among the faster routes, and its consistent ~700 ms floor is gone.
- **Judgment:** Resolved on the numbers. Note: /planning/analyses is now the slowest (median 964 ms), but the analyses table has grown substantially from audit sessions creating analyses all day (data-volume confound), and its load also carries the footer-shift streaming pattern (finding 08 / new finding 10) — I am not raising a new latency finding on contaminated data.

### 08-performance-motion-06 — Occasional multi-second dev-server outliers → **UNCHANGED**
- **Fresh evidence:** Same pattern this cycle: one /planning/analyses warm reload at 5.6 s and one /planning/integrations at 5.0 s during the sweep, coinciding with `[Fast Refresh] rebuilding` console lines; immediate repeats returned to 0.6–1.1 s (`08pm-v-warmup-client.json`). First `/login` contact this session took 41 s (cold compile + degraded phase).
- **Judgment:** Still dev-environment noise, still not evidence of a product defect, still worth a production re-check before anyone treats a multi-second warm load as real. Low confidence by construction, as before.

### 08-performance-motion-07 — Headline gradient paints continuously, never idles → **RESOLVED**
- **Fresh evidence:** Scrolled to page bottom, `document.getAnimations()` now reports the gradient `paused`; back at top it is `running` again (`08pm-v-hero-results.json`, `gradientAnimations`) — an IntersectionObserver sets `animationPlayState` (`animated-gradient-text.tsx:36-46`). Under `prefers-reduced-motion: reduce` the animation is removed entirely (`getAnimations()` = [], `globals.css:107-111`), which the canvas already did and the gradient previously did not. The hero pause control also pauses it via `[data-hero-motion="paused"] .animated-gradient-text { animation-play-state: paused !important }` (`globals.css:103-105`) — verified live: paused state + resume both observed.
- **Judgment:** Fixed to the hero-canvas standard, exactly as recommended.

### 08-performance-motion-08 — /planning/analyses only client route with nonzero load CLS → **UNCHANGED** (now attributed)
- **Fresh evidence:** Warm-reload CLS 0.0205–0.0226 (before 0.0232); all other measured list-level routes remain 0.0. This cycle I captured layout-shift sources: the single shift is the app **footer** ("ARCHITECT provides planning analysis, not legal…") sitting at the viewport bottom of the streaming shell and being pushed off-screen when the deferred table content arrives (~t+1.7 s) (`08pm-v07-cls-attrib.js` output).
- **Judgment:** Numerically unchanged and still inside the "good" band; the mechanism is now identified (streamed content vs. already-painted footer), which also explains the larger new shift on the analysis detail page (new finding 10). Reserving main-content min-height in the route loading states would fix both.

### 08-performance-motion-09 — Dormant animated grid component with no safeguards → **RESOLVED**
- **Fresh evidence:** `interactive-grid-pattern.tsx` no longer exists anywhere in the repo (`find apps -name "interactive-grid-pattern*"` → empty; `components/ui/` now contains only `animated-gradient-text.tsx`). Removed in commit df18ff4 ("drop dormant grid component").
- **Judgment:** The landmine was deleted, per the recommendation's first option.

## New findings

### 08-performance-motion-10 — Analysis detail page loads with the client's largest layout shift (CLS 0.0544: footer pushed by streamed content)
- **Severity:** minor · **Confidence:** high · **App:** client
- **Affected user task:** Opening an analysis (the product's main reading surface).
- **OBSERVED:** Warm reloads of a demo analysis detail page produced CLS 0.0544 on both trials (`08pm-v-client-results.json`) — the highest CLS now measurable in the client (before-cycle: detail was only measured via soft-nav, +0.0126). Source attribution shows a single shift at ~t+2.3 s: the sticky-bottom footer rendered with the streaming shell at y=851 is pushed out of the viewport when the page's deferred content (the detail sections/banners/tables added this cycle make the streamed block taller) arrives (`08pm-v07-cls-attrib.js`). Same mechanism as the analyses list (finding 08), roughly doubled.
- **INTERPRETATION:** Still under the 0.1 "good" threshold, but it is a visible full-footer jump on the most-visited deep page, and it grew with this cycle's added detail-page content. Facts: the CLS values and the attributed source. Interpretation: reserving a taller min-height in `planning/analyses/[id]/loading.tsx` (and the list's loading state) would eliminate it.

### 08-performance-motion-11 — Hero motion toggle pops in after hydration, adding a small layout shift to every home load (CLS 0.0005 → 0.0066)
- **Severity:** minor · **Confidence:** high · **App:** marketing
- **Affected user task:** Landing-page first impression (and CLS budget of the flagship page).
- **OBSERVED:** Home load CLS rose from 0.0005 (before) to 0.0066, as a single shift of the hero content container at t≈0.7–1.8 s, reproduced on repeated loads (`08pm-v-hero-results.json`; source attribution run). Cause in source: `HeroMotionToggle` initializes `reducedMotion` to `true` and renders `null` until its effect runs (`hero-motion-toggle.tsx:14,43`), so the server HTML has no button and the control mounts only after hydration, growing the hero column.
- **INTERPRETATION:** The control itself is excellent (see journeys below) and 0.0066 is well inside budget — but this is a by-design hydration pop-in on the page that previously scored a near-perfect 0.0005, and it will also delay the control's availability on slow devices. Rendering the button server-side (visually hidden or default-visible, since reduced-motion users get it hidden via CSS or an early inline check) would remove the shift.

No other new performance or motion issues: no console errors, no failed requests (beyond benign `_rsc` prefetch aborts), no new long-task patterns at 1x, heap stable (13.5 MB after home + interactions), and none of the prohibited-content categories appeared on any route I visited.

## Journeys re-tested

1. Marketing warm sweep: /, /product, /sample-analysis, /request-demo, /safety, /legal (3 loads each; console + network capture).
2. Home hero: FPS @1x and @4x (8 total @4x runs across 3 sessions + isolation runs), scroll-offscreen pause, simulated hidden-tab pause, resume, per-callback draw-cost timing, canvas-vs-gradient isolation, reduced-motion static frame, video with the pause control exercised.
3. NEW pause/play control: Pause → page rAF 0 calls/sec + gradient `paused` + `data-hero-motion="paused"` on `<html>`; Play → 60.5 calls/sec + gradient `running`; control hidden under reduced motion (count 0); screenshots `--hero-paused.png`, `--hero-reduced-motion.png`.
4. /sample-analysis: full staged run @1x and @4x with 250 ms row-geometry sampling (video), Replay, Skip (86 ms), reduced-motion bypass (177 ms), CLS during run and result reveal; two extra @4x FPS re-runs to disprove an outlier reading.
5. Client (manager@acme.test): login → full 13-route warm sweep (3 loads each) → warm-reload CLS with source attribution on dashboard, capacity, context, analyses, reports, usage, analysis detail → 6-trial soft-nav medians (analyses/reports/dashboard).
6. Analysis detail → Recompute with overrides (reviewerCapacityMultiplier) @1x and @4x: pending-state timing via in-page MutationObserver, live-region capture, arrival focus/announcement/URL-marker check, resulting new analysis page.
7. Long-page scroll @4x: analysis detail (7,279 px), /planning/capacity (1,782 px), /planning/context (1,298 px), home with hero visible.

## Limitations / uncertainty

- **Dev servers throughout; absolute latencies remain upper bounds.** Production verification is still required before prioritizing findings 01 and the residual recompute latency.
- **The 4x-throttle FPS metric is environment-bimodal on this machine.** Early-session runs read 14–20 fps with frames quantized at exactly 100 ms; later runs read 34–48 fps on identical code. Controls (trivial rAF @4x = 60 fps; callback cost 1.9 ms @4x; staged-run re-runs at 56–59 fps) show the low phase was machine state (plausibly P/E-core scheduling or a contended phase of the shared box), not the app. I report stable-phase numbers as the comparison basis and did not flag any FPS regression, because none survives the controls.
- **Shared, degraded client dev server during part of my window**: 41 s first /login, `networkidle` not settling for 13–23 s early on, `[Fast Refresh] rebuilding` events mid-sweep, and an analyses table grown by other audit sessions' data — the analyses-list nav median (964 ms) is contaminated by data volume and is not treated as a regression signal.
- **Hidden-tab test simulated** (overriding `document.hidden` + dispatching `visibilitychange`), as before.
- Headless Chromium + CDP throttle approximates but is not a real low-end laptop; GPU path differs (software raster here — the hero @4x numbers are pessimistic on the raster side).
- The @1x arrival-feedback probe fired pre-hydration and returned empty; the @4x probe observed the focus move + announcement, which I treat as the valid observation.
- I did not re-measure /product scroll or first-seed "Load demo project" latency this cycle; dark mode again not separately profiled.

## Verdict

The implementation materially improved the things it touched, and I found no performance regression that survives controls. Resolved: staged-run layout stability (0.0345 → 0.0001, zero row drift), the "instantly" copy gap (now "in seconds", and measured 3.2 s with 11–38 ms feedback plus arrival focus/announcement), gradient-text idling (now offscreen-paused + reduced-motion-disabled), the dashboard nav outlier (932 → 420 ms median), and the dormant grid component (deleted). The new pause/play hero control genuinely works — pausing stops both the rAF loop and the gradient, resuming restores both — and is correctly hidden under reduced motion. Still open: the hero's sub-50 fps at 4x throttle (code unchanged; needs production verification or the static-layer cache), the ~8 s staged theater with its wobble (duration unchanged), and dev-server outlier noise. New, both minor: the analysis detail page's footer-push CLS (0.0544, the client's largest) and the motion toggle's hydration pop-in (home CLS 0.0005 → 0.0066).
