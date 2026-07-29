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
 * The staged loading sequence reuses the original sample-demo machinery
 * (per-stage progress bar with spinner, rows lighting up with 500ms
 * transitions, a hold between phases, Skip, and a reduced-motion bypass
 * straight to the result) - only the stages' content changed to the
 * absorption-ceiling workflow.
 */
type DemoStage = "idle" | "running" | "result";

const STAGE_DURATION_MS = 1500;
const STAGE_HOLD_MS = 450;
const PROGRESS_TICK_MS = 120;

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

/** The original spinner + animated progress bar block. */
function StageProgress({
  label,
  detail,
  progress,
}: {
  label: string;
  detail: string;
  progress: number;
}) {
  return (
    <div className="border border-outline-variant bg-background p-4">
      <div className="flex items-center justify-between gap-stack-md">
        <div>
          <p className="font-sans text-label-caps uppercase tracking-widest text-gold">
            {label}
          </p>
          <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
            {detail}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="h-5 w-5 shrink-0 animate-spin rounded-full border border-outline-variant border-t-gold"
        />
      </div>
      <div className="mt-4 h-2 border border-outline-variant">
        <div
          className="h-full bg-gold transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function StageRow({
  label,
  state,
}: {
  label: string;
  state: "done" | "active" | "pending";
}) {
  return (
    <div
      className={`border px-4 py-2.5 transition-all duration-500 ${
        state === "active"
          ? "border-gold bg-surface-container-low opacity-100"
          : state === "done"
            ? "border-outline-variant bg-background opacity-100"
            : "border-outline-variant bg-background opacity-50"
      }`}
    >
      <span
        className={`font-sans text-body-sm ${
          state === "active"
            ? "text-gold"
            : state === "done"
              ? "text-on-surface"
              : "text-on-surface-variant"
        }`}
      >
        {state === "done" ? "✓ " : ""}
        {label}
      </span>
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
  const [stageIndex, setStageIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);

  const recommended = useMemo(
    () => SAMPLE_SCENARIOS.find((s) => s.status === "recommended"),
    [],
  );
  const alternatives = useMemo(
    () => SAMPLE_SCENARIOS.filter((s) => s.status === "rejected"),
    [],
  );

  // Original timing model: per-stage progress creeps to 92, snaps to 100,
  // holds, then the next stage begins; the final stage hands off to result.
  useEffect(() => {
    if (stage !== "running") return;

    setStageProgress(4);
    const progressInterval = window.setInterval(() => {
      setStageProgress((current) => Math.min(current + 8, 92));
    }, PROGRESS_TICK_MS);

    let holdTimeout: number | undefined;
    const done = window.setTimeout(() => {
      window.clearInterval(progressInterval);
      setStageProgress(100);
      holdTimeout = window.setTimeout(() => {
        if (stageIndex >= SAMPLE_STAGES.length - 1) {
          setStage("result");
        } else {
          setStageIndex((current) => current + 1);
        }
      }, STAGE_HOLD_MS);
    }, STAGE_DURATION_MS);

    return () => {
      window.clearInterval(progressInterval);
      window.clearTimeout(done);
      if (holdTimeout) window.clearTimeout(holdTimeout);
    };
  }, [stage, stageIndex]);

  function run() {
    if (prefersReducedMotion) {
      setStage("result");
      return;
    }
    setStageIndex(0);
    setStage("running");
  }

  function reset() {
    setStage("idle");
    setStageIndex(0);
    setStageProgress(0);
  }

  const currentStage = SAMPLE_STAGES[stageIndex];

  return (
    <Card>
      <div className="space-y-stack-md" aria-live="polite">
        {stage === "idle" ? (
          <div>
            <p className="font-sans text-body-md text-on-surface-variant">
              Watch ARCHITECT work the question above — from backlog to a
              ranked, feasible plan.
            </p>
            <div className="mt-stack-md">
              <Button onClick={run}>Plan the quarter</Button>
            </div>
          </div>
        ) : null}

        {stage === "running" ? (
          <>
            <div className="flex items-start justify-between gap-stack-md">
              <p className="eyebrow">Planning the quarter</p>
              <button
                type="button"
                onClick={() => setStage("result")}
                className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
              >
                Skip
              </button>
            </div>
            <StageProgress
              label={currentStage.label}
              detail={currentStage.detail}
              progress={stageProgress}
            />
            <div className="grid gap-2">
              {SAMPLE_STAGES.map((step, index) => (
                <StageRow
                  key={step.id}
                  label={step.label}
                  state={
                    index < stageIndex
                      ? "done"
                      : index === stageIndex
                        ? "active"
                        : "pending"
                  }
                />
              ))}
            </div>
          </>
        ) : null}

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

            <details className="border border-outline-variant bg-background">
              <summary className="cursor-pointer px-4 py-3 font-sans text-body-sm text-on-surface-variant hover:text-gold">
                Methodology, assumptions, and full scenario detail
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
                <div className="border-t border-outline-variant pt-3">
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
                <p className="font-sans text-body-sm text-on-surface-variant">
                  Fixed illustrative numbers, shaped like the product&apos;s real
                  output. In the product, every figure is computed
                  deterministically from your imported context and backlog.
                </p>
              </div>
            </details>
          </div>
        ) : null}

        <p className="font-sans text-[11px] uppercase tracking-widest text-on-surface-variant">
          Illustrative sample — fixed data
        </p>
      </div>
    </Card>
  );
}
