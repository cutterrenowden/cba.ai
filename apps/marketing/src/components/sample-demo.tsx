"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";
import {
  SAMPLE_ABSORPTION,
  SAMPLE_HEADLINE,
  SAMPLE_ORG,
  SAMPLE_SCENARIOS,
  SAMPLE_SENSITIVITY,
  SAMPLE_STAGES,
  type SampleScenario,
  type Triplet,
} from "@/lib/sample-analysis";

type DemoStage = "idle" | "computing" | "result";

const STAGE_STEP_MS = 1800;

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: value >= 1_000_000 ? "compact" : "standard",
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

function ScenarioCard({ scenario }: { scenario: SampleScenario }) {
  const isRejected = scenario.status === "rejected";
  const isRecommended = scenario.status === "recommended";

  return (
    <div
      className={`border p-4 ${
        isRecommended
          ? "border-gold bg-surface-container-low"
          : "border-outline-variant bg-background"
      } ${isRejected ? "opacity-80" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-display text-headline-md text-on-surface">
          {scenario.label}
        </h3>
        <span
          className={`shrink-0 border px-2 py-0.5 font-sans text-[11px] uppercase tracking-widest ${
            isRecommended
              ? "border-gold text-gold"
              : isRejected
                ? "border-outline-variant text-on-surface-variant"
                : "border-outline-variant text-on-surface"
          }`}
        >
          {scenario.status}
        </span>
      </div>

      {isRejected && scenario.rejectionCode ? (
        <p className="mt-3 border border-outline-variant bg-surface-container-low px-3 py-2 font-sans text-body-sm text-on-surface">
          <span className="font-mono text-[12px] text-gold">
            {scenario.rejectionCode}
          </span>{" "}
          — {scenario.rejectionReason}
        </p>
      ) : null}

      <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <dt className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Cost (O – E – P)
          </dt>
          <dd className="mt-1 font-sans text-body-sm text-on-surface">
            {formatRange(scenario.costUsd, "usd")}
          </dd>
        </div>
        <div>
          <dt className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Duration (O – E – P)
          </dt>
          <dd className="mt-1 font-sans text-body-sm text-on-surface">
            {formatRange(scenario.durationWeeks, "weeks")}
          </dd>
        </div>
      </dl>

      <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
        Binding constraint: {scenario.bindingConstraint}
      </p>

      <ul className="mt-3 space-y-1 border-t border-outline-variant pt-3">
        {scenario.composition.map((line) => (
          <li
            key={line}
            className="font-sans text-body-sm leading-relaxed text-on-surface-variant"
          >
            · {line}
          </li>
        ))}
      </ul>

      {scenario.notes.map((note) => (
        <p
          key={note}
          className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface"
        >
          {note}
        </p>
      ))}
    </div>
  );
}

export function SampleDemo() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [stage, setStage] = useState<DemoStage>("idle");
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (stage !== "computing") return;

    setStepIndex(0);
    const interval = window.setInterval(() => {
      setStepIndex((current) => {
        if (current >= SAMPLE_STAGES.length - 1) {
          window.clearInterval(interval);
          window.setTimeout(() => setStage("result"), STAGE_STEP_MS / 2);
          return current;
        }
        return current + 1;
      });
    }, STAGE_STEP_MS);

    return () => window.clearInterval(interval);
  }, [stage]);

  function run() {
    if (prefersReducedMotion) {
      setStage("result");
      return;
    }
    setStage("computing");
  }

  return (
    <Card>
      <div className="space-y-stack-md" aria-live="polite">
        <div className="border-b border-outline-variant pb-stack-md">
          <p className="eyebrow">Illustrative sample — fixed data</p>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            {SAMPLE_HEADLINE.question}
          </h2>
          <p className="prose-muted mt-2 max-w-2xl">
            {SAMPLE_ORG.name}: {SAMPLE_ORG.engineers} engineers,{" "}
            {SAMPLE_ORG.teams} teams, {SAMPLE_ORG.backlogEpics} epics.{" "}
            {SAMPLE_ORG.mandate} Deadline {SAMPLE_ORG.deadline}.
          </p>
        </div>

        {stage === "idle" ? (
          <div>
            <Button onClick={() => run()}>Plan the quarter</Button>
            <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
              Fixed sample numbers, shaped like the product&apos;s real output.
              In the product, every figure is computed deterministically from
              your imported context and backlog.
            </p>
          </div>
        ) : null}

        {stage === "computing" ? (
          <ol className="space-y-3">
            {SAMPLE_STAGES.map((step, index) => {
              const state =
                index < stepIndex
                  ? "done"
                  : index === stepIndex
                    ? "active"
                    : "pending";
              return (
                <li
                  key={step.id}
                  className={`border px-4 py-3 transition-all duration-500 ${
                    state === "active"
                      ? "border-gold bg-surface-container-low"
                      : "border-outline-variant bg-background"
                  } ${state === "pending" ? "opacity-60" : ""}`}
                >
                  <div className="flex items-center justify-between gap-stack-md">
                    <div>
                      <p
                        className={`font-sans text-label-caps uppercase tracking-widest ${
                          state === "active" ? "text-gold" : "text-on-surface"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                        {step.detail}
                      </p>
                    </div>
                    {state === "active" ? (
                      <div
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0 animate-spin rounded-full border border-outline-variant border-t-gold"
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : null}

        {stage === "result" ? (
          <div className="space-y-stack-md">
            <div className="border border-gold/40 bg-surface-container-low p-4">
              <p className="font-sans text-label-caps uppercase tracking-widest text-gold">
                The absorption ceiling
              </p>
              <p className="mt-2 font-display text-headline-md text-on-surface">
                {SAMPLE_ABSORPTION.ceilingVsCurrentOutput} current agent output
              </p>
              <p className="mt-1 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                The org sustains{" "}
                {SAMPLE_ABSORPTION.reviewHoursPerWeekAvailable} senior review
                hours/week; the AI-heavy plan needs{" "}
                {SAMPLE_ABSORPTION.reviewHoursPerWeekRequiredByAiHeavy}. Review
                capacity — not agent speed — sets the delivery date.
                Reviewer-bound plans still schedule; they stretch until a
                deadline or budget makes them infeasible.
              </p>
            </div>

            <div className="grid gap-gutter md:grid-cols-2">
              {SAMPLE_SCENARIOS.map((scenario) => (
                <ScenarioCard key={scenario.id} scenario={scenario} />
              ))}
            </div>

            <div className="border border-outline-variant p-4">
              <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface">
                When does this recommendation flip?
              </p>
              <ul className="mt-3 space-y-2">
                {SAMPLE_SENSITIVITY.map((flip) => (
                  <li
                    key={flip.id}
                    className="font-sans text-body-sm leading-relaxed text-on-surface-variant"
                  >
                    <span className="text-on-surface">{flip.assumption}</span>{" "}
                    — currently {flip.currentValue}; {flip.flipsAt}:{" "}
                    {flip.flipsTo}.
                  </li>
                ))}
              </ul>
            </div>

            <p className="font-sans text-body-sm text-on-surface-variant">
              {SAMPLE_HEADLINE.answer}
            </p>

            <Button variant="secondary" onClick={() => setStage("idle")}>
              Reset
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
