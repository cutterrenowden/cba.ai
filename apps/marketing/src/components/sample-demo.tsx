"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/marketing/button";
import { Card } from "@/components/marketing/card";
import {
  SAMPLE_WORKSPACES,
  runSampleAnalysis,
  type SampleScenarioRow,
  type SampleTicket,
  type SampleWorkspace,
} from "@/lib/sample-analysis";

type DemoStage = "idle" | "scanning" | "assessing" | "result";

const SCAN_DURATION_MS = 5200;
const ASSESS_DURATION_MS = 4600;
const STAGE_HOLD_MS = 450;

const REJECTION_LABELS: Record<string, string> = {
  REVIEWER_CAPACITY_EXCEEDED: "reviewer-bound",
  DEADLINE_EXCEEDED: "misses deadline",
  BUDGET_EXCEEDED: "over budget",
  AI_ON_SECURITY_SENSITIVE: "AI-usage policy",
};

function statusText(row: SampleScenarioRow): string {
  if (row.status === "recommended") return "Recommended";
  if (row.status === "feasible") return "Feasible alternative";
  const reason = row.rejectionCode
    ? REJECTION_LABELS[row.rejectionCode] ?? "policy gate"
    : "policy gate";
  return `Rejected — ${reason}`;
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
          Synthetic Jira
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
  const [selectedId, setSelectedId] = useState(SAMPLE_WORKSPACES[0].id);
  const [scanIndex, setScanIndex] = useState(0);
  const [assessStep, setAssessStep] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);

  const selectedWorkspace =
    SAMPLE_WORKSPACES.find((workspace) => workspace.id === selectedId) ??
    SAMPLE_WORKSPACES[0];
  const result = useMemo(
    () => runSampleAnalysis(selectedWorkspace.id),
    [selectedWorkspace],
  );
  const scanTickets = useMemo(
    () => selectedWorkspace.backlogPreview,
    [selectedWorkspace],
  );
  const selectedScanIndex = selectedWorkspace.constraintIndex;
  const assessSignals = result.signals;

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

  function runAnalysis(workspace: SampleWorkspace = selectedWorkspace) {
    setSelectedId(workspace.id);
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

  const ceilingPercent = result.ceiling.supportsPercent;

  return (
    <Card>
      <div className="space-y-stack-md" aria-live="polite">
        {stage === "idle" ? (
          <>
            <div>
              <p className="eyebrow">Interactive sample</p>
              <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                Pick a synthetic workspace, then watch the plan form.
              </h2>
              <p className="prose-muted mt-2 max-w-2xl">
                ARCHITECT reads the backlog, profiles what needs human care,
                and ranks staffing scenarios — engineers, AI agents, and
                contractors — against your constraints. Every workspace below
                is fictional.
              </p>
            </div>
            <div className="grid gap-3">
              {SAMPLE_WORKSPACES.map((workspace) => (
                <button
                  key={workspace.id}
                  type="button"
                  onClick={() => setSelectedId(workspace.id)}
                  className="text-left"
                >
                  <TicketRow
                    ticket={workspace.ticket}
                    active={workspace.id === selectedId}
                  />
                </button>
              ))}
            </div>
            <Button type="button" onClick={() => runAnalysis()}>
              Run the analysis
            </Button>
          </>
        ) : null}

        {stage === "scanning" ? (
          <>
            <div className="flex items-start justify-between gap-stack-md">
              <div>
                <p className="eyebrow">Reading the backlog</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  Finding what binds the plan.
                </h2>
                <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                  Reading the synthetic Jira backlog — effort, dependencies,
                  security sensitivity, and review load — before any scenario
                  is priced.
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
              label="Normalizing work items"
              detail="Issues become normalized work items with dependencies and review demand."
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
                <p className="eyebrow">Profiling the work</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  {selectedWorkspace.ticket.title}
                </h2>
                <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                  Scoring AI suitability and review intensity per epic, then
                  computing how much agent output review capacity can absorb.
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
              label="Computing the absorption ceiling"
              detail="Senior review hours sustained vs the review load each staffing mix creates."
              progress={stageProgress}
            />
            <TicketRow ticket={selectedWorkspace.ticket} active />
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
                <span>{result.ceiling.bindingLabel}</span>
                <span>{result.ceiling.caption}</span>
              </div>
              <div className="h-2 border border-outline-variant">
                <div
                  className="h-full bg-gold transition-all duration-700"
                  style={{ width: `${ceilingPercent}%` }}
                />
              </div>
            </div>
          </>
        ) : null}

        {stage === "result" ? (
          <>
            <div className="flex flex-col gap-stack-md md:flex-row md:items-start md:justify-between">
              <div>
                <p className="eyebrow">Ranked staffing scenarios</p>
                <h2 className="mt-2 font-display text-headline-lg text-on-surface">
                  {result.recommendedLabel ?? "No viable plan"}
                </h2>
                <p className="mt-2 max-w-2xl font-sans text-body-sm leading-relaxed text-on-surface-variant">
                  {result.rationale}
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                className="font-sans text-label-caps uppercase tracking-widest text-gold hover:text-on-surface"
              >
                Run another workspace
              </button>
            </div>

            <TicketRow ticket={selectedWorkspace.ticket} active />

            <div className="grid gap-3 sm:grid-cols-3">
              {result.stats.map((stat, index) => (
                <div key={stat.label} className="border border-outline-variant p-4">
                  <p className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                    {stat.label}
                  </p>
                  <p
                    className={`mt-1 font-display text-headline-md ${
                      index === 0 ? "text-gold" : "text-on-surface"
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <ul className="divide-y divide-outline-variant border border-outline-variant">
              {result.rows.map((row) => {
                const isRecommended = row.status === "recommended";

                return (
                  <li
                    key={row.id}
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
                        {row.oneLiner}
                      </p>
                    </div>
                    <div className="font-sans text-body-sm text-on-surface-variant sm:text-right">
                      <p className={isRecommended ? "font-medium text-gold" : ""}>
                        {statusText(row)}
                      </p>
                      <p>
                        {row.costShort} · {row.delivery}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="font-sans text-body-sm text-on-surface-variant">
              Illustrative figures from a fictional workspace. In the product,
              every number is computed deterministically from your imported
              context and backlog — never by a language model.
            </p>
          </>
        ) : null}
      </div>
    </Card>
  );
}
