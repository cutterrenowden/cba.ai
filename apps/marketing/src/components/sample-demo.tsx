"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";
import {
  SAMPLE_DECOY_TICKETS,
  SAMPLE_SCENARIOS,
  runSampleAnalysis,
  type SampleScenario,
  type SampleTicket,
} from "@/lib/sample-analysis";

type DemoStage = "idle" | "scanning" | "assessing" | "result";

const SCAN_DURATION_MS = 5200;
const ASSESS_DURATION_MS = 4600;
const STAGE_HOLD_MS = 450;

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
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

function TicketRow({
  ticket,
  active = false,
}: {
  ticket: SampleTicket;
  active?: boolean;
}) {
  return (
    <div
      className={`border px-4 py-3 transition-all duration-500 ${
        active
          ? "border-gold bg-surface-container-low opacity-100"
          : "border-outline-variant bg-background opacity-70"
      }`}
    >
      <div className="flex items-start justify-between gap-stack-md">
        <div>
          <p className={active ? "font-sans text-body-sm text-gold" : "font-sans text-body-sm text-on-surface"}>
            {ticket.key}
          </p>
          <p className="mt-1 font-display text-headline-md text-on-surface">
            {ticket.title}
          </p>
        </div>
        <span className="shrink-0 font-sans text-[11px] uppercase tracking-widest text-on-surface-variant">
          Jira
        </span>
      </div>
      <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
        {ticket.source}
      </p>
    </div>
  );
}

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

export function SampleDemo() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [stage, setStage] = useState<DemoStage>("idle");
  const [selectedId, setSelectedId] = useState(SAMPLE_SCENARIOS[0].id);
  const [scanIndex, setScanIndex] = useState(0);
  const [assessStep, setAssessStep] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);

  const selectedScenario =
    SAMPLE_SCENARIOS.find((scenario) => scenario.id === selectedId) ??
    SAMPLE_SCENARIOS[0];
  const result = useMemo(
    () => runSampleAnalysis(selectedScenario.input),
    [selectedScenario],
  );
  const recommendedRow = result.rows.find(
    (row) => row.optionType === result.recommendedOption,
  );
  const scanTickets = useMemo(
    () => [
      SAMPLE_DECOY_TICKETS[0],
      selectedScenario.ticket,
      SAMPLE_DECOY_TICKETS[1],
      SAMPLE_DECOY_TICKETS[2],
      SAMPLE_DECOY_TICKETS[3],
    ],
    [selectedScenario],
  );
  const selectedScanIndex = scanTickets.findIndex(
    (ticket) => ticket.key === selectedScenario.ticket.key,
  );
  const assessSignals = result.taskInsight.signals.length
    ? result.taskInsight.signals
    : [{ id: "category", label: result.taskInsight.categoryLabel }];

  useEffect(() => {
    if (stage !== "scanning") {
      return;
    }

    setScanIndex(0);
    setStageProgress(4);
    const interval = window.setInterval(() => {
      setScanIndex((current) =>
        current >= scanTickets.length - 1 ? selectedScanIndex : current + 1,
      );
    }, 820);
    const progressInterval = window.setInterval(() => {
      setStageProgress((current) => Math.min(current + 3, 92));
    }, 160);
    let transitionTimeout: number | undefined;
    const done = window.setTimeout(() => {
      window.clearInterval(interval);
      window.clearInterval(progressInterval);
      setScanIndex(selectedScanIndex);
      setStageProgress(100);
      transitionTimeout = window.setTimeout(() => {
        setStage("assessing");
      }, STAGE_HOLD_MS);
    }, SCAN_DURATION_MS);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(progressInterval);
      window.clearTimeout(done);
      if (transitionTimeout) {
        window.clearTimeout(transitionTimeout);
      }
    };
  }, [scanTickets.length, selectedScanIndex, stage]);

  useEffect(() => {
    if (stage !== "assessing") {
      return;
    }

    setAssessStep(0);
    setStageProgress(5);
    const stepDelay = Math.max(
      700,
      Math.floor(ASSESS_DURATION_MS / (assessSignals.length + 2)),
    );
    const interval = window.setInterval(() => {
      setAssessStep((current) =>
        current >= assessSignals.length ? current : current + 1,
      );
    }, stepDelay);
    const progressInterval = window.setInterval(() => {
      setStageProgress((current) => Math.min(current + 4, 92));
    }, 180);
    let transitionTimeout: number | undefined;
    const done = window.setTimeout(() => {
      window.clearInterval(interval);
      window.clearInterval(progressInterval);
      setAssessStep(assessSignals.length);
      setStageProgress(100);
      transitionTimeout = window.setTimeout(() => {
        setStage("result");
      }, STAGE_HOLD_MS);
    }, ASSESS_DURATION_MS);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(progressInterval);
      window.clearTimeout(done);
      if (transitionTimeout) {
        window.clearTimeout(transitionTimeout);
      }
    };
  }, [assessSignals.length, stage]);

  function runAnalysis(scenario: SampleScenario = selectedScenario) {
    setSelectedId(scenario.id);
    if (prefersReducedMotion) {
      setStage("result");
      return;
    }
    setStage("scanning");
  }

  function reset() {
    setStage("idle");
    setScanIndex(0);
    setAssessStep(0);
    setStageProgress(0);
  }

  const intensityPercent = Math.round(result.taskInsight.effectiveComplexity * 100);

  return (
    <Card>
      <div className="space-y-stack-md" aria-live="polite">
        {stage === "idle" ? (
          <>
            <div>
              <p className="eyebrow">Live sample</p>
              <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                Pick a ticket, then watch the route form.
              </h2>
              <p className="prose-muted mt-2 max-w-2xl">
                ARCHITECT reads work context, sizes what needs care, and compares
                AI, human, and hybrid paths.
              </p>
            </div>
            <div className="grid gap-3">
              {SAMPLE_SCENARIOS.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setSelectedId(scenario.id)}
                  className="text-left"
                >
                  <TicketRow
                    ticket={scenario.ticket}
                    active={scenario.id === selectedId}
                  />
                </button>
              ))}
            </div>
            <Button type="button" onClick={() => runAnalysis()}>
              Run analysis
            </Button>
          </>
        ) : null}

        {stage === "scanning" ? (
          <>
            <div className="flex items-start justify-between gap-stack-md">
              <div>
                <p className="eyebrow">Scanning Jira + Slack</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  Finding work with routing signal.
                </h2>
                <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                  Reading recent tickets, Slack channels, ownership, and
                  incident context before selecting a work item.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage("result")}
                className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
              >
                Skip
              </button>
            </div>
            <StageProgress
              label="Combining context"
              detail="Checking ticket metadata, Slack activity, and routing signals."
              progress={stageProgress}
            />
            <div className="grid gap-2">
              {scanTickets.map((ticket, index) => (
                <TicketRow
                  key={ticket.key}
                  ticket={ticket}
                  active={index === scanIndex}
                />
              ))}
            </div>
          </>
        ) : null}

        {stage === "assessing" ? (
          <>
            <div className="flex items-start justify-between gap-stack-md">
              <div>
                <p className="eyebrow">Assessing intensity</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  {selectedScenario.ticket.title}
                </h2>
                <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                  Translating the selected ticket into structured signals before
                  comparing AI, human, and hybrid paths.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage("result")}
                className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
              >
                Skip
              </button>
            </div>
            <StageProgress
              label="Sizing the work"
              detail="Signals light up as ARCHITECT scores risk, quality, and turnaround."
              progress={stageProgress}
            />
            <TicketRow ticket={selectedScenario.ticket} active />
            <div className="grid gap-2">
              {assessSignals.map((signal, index) => (
                <div
                  key={signal.id}
                  className={`border px-4 py-3 transition-all duration-500 ${
                    index < assessStep
                      ? "border-gold bg-surface-container-low text-gold opacity-100"
                      : "border-outline-variant text-on-surface-variant opacity-60"
                  }`}
                >
                  <span className="font-sans text-body-sm">{signal.label}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-2 flex justify-between font-sans text-body-sm text-on-surface-variant">
                <span>{result.taskInsight.complexityLabel}</span>
                <span>{intensityPercent}% intensity</span>
              </div>
              <div className="h-2 border border-outline-variant">
                <div
                  className="h-full bg-gold transition-all duration-700"
                  style={{ width: `${intensityPercent}%` }}
                />
              </div>
            </div>
          </>
        ) : null}

        {stage === "result" ? (
          <>
            <div className="flex flex-col gap-stack-md md:flex-row md:items-start md:justify-between">
              <div>
                <p className="eyebrow">Route recommendation</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  {result.recommendedLabel ?? "No viable option"}
                </h2>
                <p className="mt-2 max-w-2xl font-sans text-body-sm leading-relaxed text-on-surface-variant">
                  {result.taskInsight.rationale}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="font-sans text-label-caps uppercase tracking-widest text-gold hover:text-on-surface"
              >
                Run another ticket
              </button>
            </div>

            <TicketRow ticket={selectedScenario.ticket} active />

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="border border-outline-variant p-4">
                <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  Confidence
                </p>
                <p className="mt-1 font-display text-headline-md text-gold">
                  {result.confidence.toFixed(2)}
                </p>
              </div>
              <div className="border border-outline-variant p-4">
                <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  Turnaround
                </p>
                <p className="mt-1 font-display text-headline-md text-on-surface">
                  {recommendedRow ? `${recommendedRow.expectedTimeHours}h` : "n/a"}
                </p>
              </div>
              <div className="border border-outline-variant p-4">
                <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  Intensity
                </p>
                <p className="mt-1 font-display text-headline-md text-on-surface">
                  {result.taskInsight.complexityLabel}
                </p>
              </div>
            </div>

            <ul className="divide-y divide-outline-variant border border-outline-variant">
              {result.rows.map((row) => {
                const isRecommended =
                  row.optionType === result.recommendedOption;
                const status = row.excluded
                  ? `Excluded: ${row.exclusionReason ?? "gate"}`
                  : isRecommended
                    ? "Recommended"
                    : "Alternative";

                return (
                  <li
                    key={row.optionType}
                    className={`grid gap-3 px-4 py-3 sm:grid-cols-[1fr_auto] ${
                      isRecommended ? "bg-surface-container-low" : ""
                    }`}
                  >
                    <div>
                      <p
                        className={`font-sans text-body-sm font-medium ${
                          isRecommended ? "text-gold" : "text-on-surface"
                        }`}
                      >
                        {row.label}
                      </p>
                      <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                        {formatMoney(row.expectedTotalCost)} cost ·{" "}
                        {row.expectedTimeHours}h turnaround · Risk{" "}
                        {row.riskScore.toFixed(2)}
                      </p>
                    </div>
                    <div className="font-sans text-body-sm text-on-surface-variant sm:text-right">
                      <p>{status}</p>
                      <p>Quality {row.expectedQuality.toFixed(2)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </div>
    </Card>
  );
}
