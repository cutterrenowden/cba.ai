"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";
import {
  SAMPLE_ABSORPTION,
  SAMPLE_INSIGHT,
  SAMPLE_SCENARIOS,
  SAMPLE_SENSITIVITY,
  SAMPLE_STAGES,
  type SampleScenario,
  type Triplet,
} from "@/lib/sample-analysis";

/**
 * The staged loading sequence keeps the original sample-demo's polished
 * feel (per-row progress bars with spinners, rows lighting up with 500ms
 * transitions, a hold before the result, Skip, and a reduced-motion
 * bypass straight to the result) and runs the stages as OVERLAPPING
 * computations: each row starts before the previous one finishes, so
 * several rows are alive at once - but starts are staggered and
 * durations equal, so completion still resolves strictly in order and
 * the sequence stays readable.
 */
type DemoStage = "idle" | "running" | "result";

/** Row i starts at i * STAGGER_MS and runs for STAGE_MS (> STAGGER_MS). */
const STAGGER_MS = 950;
const STAGE_MS = 2600;
const STAGE_HOLD_MS = 450;
const PROGRESS_TICK_MS = 80;

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 1,
    notation: "compact",
    compactDisplay: "short",
  }).format(value);
}

function formatRange(triplet: Triplet, unit: "usd" | "weeks"): string {
  if (unit === "usd") {
    return `${formatMoney(triplet.optimistic)} – ${formatMoney(triplet.expected)} – ${formatMoney(triplet.pessimistic)}`;
  }
  return `${triplet.optimistic} – ${triplet.expected} – ${triplet.pessimistic} wks`;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);

    function onChange(event: MediaQueryListEvent) {
      setReduced(event.matches);
    }

    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

type RowState = "pending" | "running" | "done";

/**
 * One computation row: label, its own mini progress bar, a spinner while
 * running, and a check when done - the original row styling with the
 * original 500ms transitions.
 */
function StageRow({
  label,
  detail,
  state,
  progress,
}: {
  label: string;
  detail: string;
  state: RowState;
  progress: number;
}) {
  return (
    <div
      className={`border px-4 py-2.5 transition-all duration-500 ${
        state === "running"
          ? "border-gold bg-surface-container-low opacity-100"
          : state === "done"
            ? "border-outline-variant bg-background opacity-100"
            : "border-outline-variant bg-background opacity-45"
      }`}
    >
      <div className="flex items-center justify-between gap-stack-md">
        <span
          className={`font-sans text-body-sm ${
            state === "running"
              ? "text-gold"
              : state === "done"
                ? "text-on-surface"
                : "text-on-surface-variant"
          }`}
        >
          {state === "done" ? "✓ " : ""}
          {label}
        </span>
        {state === "running" ? (
          <span className="flex shrink-0 items-center gap-2">
            {/* aria-hidden: the card is a polite live region, and this
                numeral changes every clock tick — it must never reach AT.
                The "N of 6 complete" counter above carries the audible
                progress instead. */}
            <span
              aria-hidden="true"
              className="w-9 text-right font-mono text-[11px] tabular-nums text-on-surface-variant"
            >
              {Math.round(progress)}%
            </span>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border border-outline-variant border-t-gold"
            />
          </span>
        ) : null}
      </div>
      {/* Always rendered (invisible when not running) so the row height is
          reserved and stage transitions cause no layout shift. */}
      <p
        aria-hidden={state !== "running"}
        className={`mt-1 font-sans text-body-sm text-on-surface-variant ${
          state === "running" ? "visible" : "invisible"
        }`}
      >
        {detail}
      </p>
      <div
        className={`mt-2 h-2 border border-outline-variant bg-outline-variant/25 transition-opacity duration-500 ${
          state === "pending" ? "opacity-40" : "opacity-100"
        }`}
      >
        <div
          className={`h-full bg-gradient-to-r from-[#8a6d1c] via-[#d4af37] to-[#e8cf6a] transition-all duration-300 ${
            state === "done" ? "opacity-60" : "opacity-100"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

/** Compact, muted row for a non-recommended scenario. */
function MutedScenarioRow({ scenario }: { scenario: SampleScenario }) {
  return (
    <div className="border border-outline-variant bg-background px-4 py-3 opacity-80">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-sans text-body-sm font-medium text-on-surface">
          {scenario.label}
        </p>
        <span className="font-sans text-[11px] uppercase tracking-widest text-on-surface-variant">
          {scenario.status}
        </span>
      </div>
      <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
        {scenario.oneLiner}
      </p>
      <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
        {scenario.delivery} · {scenario.costShort} · {scenario.bindingConstraint}
      </p>
    </div>
  );
}

export function SampleDemo() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [stage, setStage] = useState<DemoStage>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const recommended = useMemo(
    () => SAMPLE_SCENARIOS.find((s) => s.status === "recommended"),
    [],
  );
  // Every non-recommended scenario stays visible in the result — including
  // the feasible Contractor boost the flip points reference (BL-38).
  const alternatives = useMemo(
    () => SAMPLE_SCENARIOS.filter((s) => s.status !== "recommended"),
    [],
  );

  // Deep link: /sample-analysis#methodology (the hero's VIEW METHODOLOGY
  // CTA) jumps straight to the result with the methodology open — no need
  // to run the staged animation first.
  useEffect(() => {
    if (window.location.hash !== "#methodology") return;
    setStage("result");
    setMethodologyOpen(true);
    const timeout = window.setTimeout(() => {
      document.getElementById("methodology")?.scrollIntoView();
    }, 50);
    return () => window.clearTimeout(timeout);
  }, []);

  const totalMs = STAGGER_MS * (SAMPLE_STAGES.length - 1) + STAGE_MS;

  // One clock drives every row. Rows start staggered and overlap; when the
  // last row's window closes, hold a beat (the original stage-hold), then
  // hand off to the result.
  useEffect(() => {
    if (stage !== "running") return;
    const started = performance.now();
    setElapsedMs(0);
    const interval = window.setInterval(() => {
      setElapsedMs(performance.now() - started);
    }, PROGRESS_TICK_MS);
    return () => window.clearInterval(interval);
  }, [stage]);

  // `finished` flips exactly once per run, so this effect sets the hold
  // timeout once instead of resetting it on every clock tick.
  const finished = elapsedMs >= totalMs;
  useEffect(() => {
    if (stage !== "running" || !finished) return;
    const hold = window.setTimeout(() => setStage("result"), STAGE_HOLD_MS);
    return () => window.clearTimeout(hold);
  }, [stage, finished]);

  /**
   * Per-row progress from the shared clock. While running, the bar eases
   * out toward a 94% cap with a small per-row wobble (rows feel alive and
   * asynchronous); it snaps to 100 only when the row's window closes -
   * and windows close strictly in order.
   */
  function rowProgress(index: number): { state: RowState; pct: number } {
    const raw = (elapsedMs - index * STAGGER_MS) / STAGE_MS;
    if (raw <= 0) return { state: "pending", pct: 0 };
    if (raw >= 1) return { state: "done", pct: 100 };
    const eased = 1 - (1 - raw) * (1 - raw);
    const wobble = 3 * Math.sin(elapsedMs / 260 + index * 1.7);
    const pct = Math.min(94, Math.max(3, eased * 92 + wobble));
    return { state: "running", pct };
  }

  function run() {
    if (prefersReducedMotion) {
      setStage("result");
      return;
    }
    setStage("running");
  }

  function reset() {
    setStage("idle");
    setElapsedMs(0);
    setMethodologyOpen(false);
  }

  return (
    <Card>
      <div className="space-y-stack-md" aria-live="polite">
        {stage === "idle" ? (
          <div>
            <p className="font-sans text-body-md text-on-surface-variant">
              Watch ARCHITECT work the question above — from backlog to a
              ranked, feasible plan.
            </p>
            {/* What pressing the button buys: the six stages and the shape
                of the ending, so the run is motivated rather than a
                mystery-meat animation. Under reduced motion the run is
                instant, so the fifteen-second promise would be false. */}
            <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
              {prefersReducedMotion
                ? "Reduced motion is on — the ranked plan and its binding constraint appear immediately."
                : "Six computation stages, about fifteen seconds. It ends in a ranked plan with the binding constraint named — skip anytime."}
            </p>
            <div className="mt-stack-md">
              <Button onClick={run}>Plan the quarter</Button>
            </div>
          </div>
        ) : null}

        {stage === "running"
          ? (() => {
              const doneCount = SAMPLE_STAGES.filter(
                (_, index) => rowProgress(index).state === "done",
              ).length;
              const overallPct = Math.min(100, (elapsedMs / totalMs) * 100);
              return (
                <>
                  <div className="flex items-center justify-between gap-stack-md">
                    <p className="eyebrow">Planning the quarter</p>
                    <div className="flex items-center gap-stack-md">
                      {/* Announced politely as it steps 0→6 — the audible
                          counterpart of the aria-hidden per-row numerals. */}
                      <span className="font-sans text-body-sm tabular-nums text-on-surface-variant">
                        {doneCount} of {SAMPLE_STAGES.length} complete
                      </span>
                      <button
                        type="button"
                        onClick={() => setStage("result")}
                        className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-1 w-full bg-outline-variant/25"
                  >
                    <div
                      className="h-full bg-gradient-to-r from-[#8a6d1c] via-[#d4af37] to-[#e8cf6a]"
                      style={{ width: `${overallPct}%` }}
                    />
                  </div>
                  <div className="grid gap-2">
                    {SAMPLE_STAGES.map((step, index) => {
                      const { state, pct } = rowProgress(index);
                      return (
                        <StageRow
                          key={step.id}
                          label={step.label}
                          detail={step.detail}
                          state={state}
                          progress={pct}
                        />
                      );
                    })}
                  </div>
                </>
              );
            })()
          : null}

        {stage === "result" ? (
          <div className="space-y-stack-md">
            <div className="flex items-start justify-between gap-stack-md">
              <div>
                <p className="eyebrow">The constraint</p>
                <h2 className="mt-2 max-w-2xl font-display text-headline-lg text-on-surface">
                  {SAMPLE_INSIGHT.headline}
                </h2>
                <p className="mt-2 font-sans text-body-md text-gold">
                  {SAMPLE_INSIGHT.subline}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="shrink-0 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
              >
                Replay
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {alternatives.map((scenario) => (
                <MutedScenarioRow key={scenario.id} scenario={scenario} />
              ))}
            </div>

            {recommended ? (
              <div className="border border-gold bg-surface-container-low p-stack-md">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-headline-md text-on-surface">
                    {recommended.label}
                  </h3>
                  <span className="border border-gold px-2 py-0.5 font-sans text-[11px] uppercase tracking-widest text-gold">
                    Recommended · Feasible
                  </span>
                </div>
                <div className="mt-stack-sm grid gap-stack-sm sm:grid-cols-3">
                  <div>
                    <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                      Expected delivery
                    </p>
                    <p className="mt-1 font-display text-headline-md text-gold">
                      {recommended.delivery}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                      Estimated cost
                    </p>
                    <p className="mt-1 font-display text-headline-md text-on-surface">
                      {recommended.costShort}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                      Binding constraint
                    </p>
                    <p className="mt-1 font-sans text-body-md text-on-surface">
                      {recommended.bindingConstraint}
                    </p>
                  </div>
                </div>
                <p className="mt-stack-sm font-sans text-body-sm leading-relaxed text-on-surface">
                  Why it works: {recommended.oneLiner}
                </p>
              </div>
            ) : null}

            <div className="border border-outline-variant bg-background px-4 py-3">
              <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface">
                When does the recommendation flip?
              </p>
              <ul className="mt-2 space-y-1.5">
                {SAMPLE_SENSITIVITY.map((flip) => (
                  <li
                    key={flip.id}
                    className="font-sans text-body-sm leading-relaxed text-on-surface-variant"
                  >
                    <span className="text-on-surface">{flip.assumption}</span> —
                    currently {flip.currentValue}; {flip.flipsAt}: {flip.flipsTo}.
                  </li>
                ))}
              </ul>
            </div>

            <details
              id="methodology"
              className="scroll-mt-24 border border-outline-variant bg-background"
              open={methodologyOpen}
              onToggle={(event) =>
                setMethodologyOpen(event.currentTarget.open)
              }
            >
              <summary className="cursor-pointer px-4 py-3 font-sans text-body-sm text-on-surface-variant hover:text-gold">
                <h2 className="inline font-sans text-body-sm font-normal">
                  Methodology, assumptions, and full scenario detail
                </h2>
              </summary>
              <div className="space-y-stack-md border-t border-outline-variant p-4">
                <div>
                  <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface">
                    The absorption ceiling
                  </p>
                  <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                    The org sustains {SAMPLE_ABSORPTION.reviewHoursPerWeekAvailable}{" "}
                    senior review hours/week; the AI-heavy plan needs{" "}
                    {SAMPLE_ABSORPTION.reviewHoursPerWeekRequiredByAiHeavy}. Review
                    capacity — not agent speed — sets the delivery date.
                    Reviewer-bound plans still schedule; they stretch until a
                    deadline or budget makes them infeasible.
                  </p>
                </div>
                <p className="font-sans text-body-sm text-on-surface-variant">
                  Cost and duration ranges below are O–E–P: optimistic –
                  expected – pessimistic.
                </p>
                {SAMPLE_SCENARIOS.map((scenario) => (
                  <div key={scenario.id} className="border-t border-outline-variant pt-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-sans text-body-sm font-medium text-on-surface">
                        {scenario.label}
                      </p>
                      <span className="font-sans text-[11px] uppercase tracking-widest text-on-surface-variant">
                        {scenario.status}
                      </span>
                    </div>
                    {scenario.rejectionCode ? (
                      <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                        <span className="font-mono text-[12px] text-gold">
                          {scenario.rejectionCode}
                        </span>{" "}
                        — {scenario.rejectionReason}
                      </p>
                    ) : null}
                    <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                      Cost (O–E–P): {formatRange(scenario.costUsd, "usd")} · Duration:{" "}
                      {formatRange(scenario.durationWeeks, "weeks")}
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {scenario.composition.map((line) => (
                        <li
                          key={line}
                          className="font-sans text-body-sm text-on-surface-variant"
                        >
                          · {line}
                        </li>
                      ))}
                    </ul>
                    {scenario.notes.map((note) => (
                      <p key={note} className="mt-1 font-sans text-body-sm text-on-surface-variant">
                        {note}
                      </p>
                    ))}
                  </div>
                ))}
                <p className="border-t border-outline-variant pt-3 font-sans text-body-sm text-on-surface-variant">
                  Fixed illustrative numbers, shaped like the product&apos;s real
                  output. In the product, every figure is computed
                  deterministically from your imported context and backlog.{" "}
                  {/* BL-22 cycle-2: the formula reference behind these
                      numbers lives on its own page. */}
                  For the cost-model formulas, accounting principles, and
                  known simplifications behind these numbers, read the{" "}
                  <a
                    href="/methodology"
                    className="font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
                  >
                    full methodology
                  </a>
                  .
                </p>
              </div>
            </details>
          </div>
        ) : null}

        {/* The page header's eyebrow already carries this label; repeat it
            only once the run/result content has pushed that header out of
            view. */}
        {stage !== "idle" ? (
          <p className="font-sans text-[11px] uppercase tracking-widest text-on-surface-variant">
            Illustrative sample — fixed data
          </p>
        ) : null}
      </div>
    </Card>
  );
}
