"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AnalysisProgress } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";

/**
 * Customer-language pipeline steps. The engine's stage enum maps onto five
 * visual steps ("profiling_work" is the long tail of Structuring work and
 * carries a per-item counter); internal agent names never appear here.
 */
const STEPS: Array<{
  key: string;
  label: string;
  stages: AnalysisProgress["stage"][];
}> = [
  { key: "read", label: "Reading backlog", stages: ["queued", "reading_backlog"] },
  { key: "structure", label: "Structuring work", stages: ["structuring_work", "profiling_work"] },
  { key: "constraints", label: "Checking team and constraints", stages: ["checking_constraints"] },
  { key: "scenarios", label: "Building scenarios", stages: ["building_scenarios"] },
  {
    key: "compare",
    label: "Comparing plans and preparing recommendation",
    stages: ["preparing_recommendation"],
  },
];

function stepIndexFor(stage: AnalysisProgress["stage"] | undefined): number {
  if (!stage) return 0;
  const index = STEPS.findIndex((step) => step.stages.includes(stage));
  return index === -1 ? 0 : index;
}

function formatElapsed(startedAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const minutes = Math.floor(seconds / 60);
  return minutes > 0 ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
}

export function AnalysisProgressPanel({
  analysisId,
  progress,
  goal,
}: {
  analysisId: string;
  progress: AnalysisProgress | null;
  goal: string;
}) {
  const router = useRouter();
  const [live, setLive] = useState<AnalysisProgress | null>(progress);
  const [now, setNow] = useState(() => Date.now());
  const [completionNote, setCompletionNote] = useState("");
  // Terminal flag: every stage renders complete once the run has finished,
  // so "Analysis ready" never sits beside a mid-progress list while the
  // server re-render is in flight (iteration-2 P3).
  const [finished, setFinished] = useState(false);
  const inFlight = useRef(false);

  // 1s clock for the elapsed line; separate from the poll so time never
  // appears frozen between polls.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Self-heal: router.refresh() can leave this view mounted for a long
  // server re-render (adversarial run: 57s behind the word "ready"). If
  // the results have not replaced the panel ~8s after readiness, force a
  // full navigation once — unmount cancels the timer on the happy path.
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => {
      window.location.reload();
    }, 8000);
    return () => clearTimeout(timer);
  }, [finished]);

  useEffect(() => {
    const poll = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const response = await fetch(`/api/v1/analyses/${encodeURIComponent(analysisId)}`, {
          cache: "no-store",
        });
        if (!response.ok) return; // transient; keep polling
        const json = (await response.json()) as {
          data?: { status?: string; progress?: AnalysisProgress | null };
        };
        const status = json.data?.status;
        if (status === "running") {
          if (json.data?.progress) setLive(json.data.progress);
        } else if (status) {
          // Terminal state: announce for AT first (the live stage list is
          // about to be replaced wholesale), then re-render server-side.
          setFinished(true);
          setCompletionNote("Analysis ready — loading results…");
          router.refresh();
        }
      } catch {
        // Transient network hiccup; the next tick retries.
      } finally {
        inFlight.current = false;
      }
    };
    const interval = setInterval(poll, 1500);
    void poll();
    return () => clearInterval(interval);
  }, [analysisId, router]);

  const activeIndex = stepIndexFor(live?.stage);
  const startedAt = live?.startedAt ?? progress?.startedAt;
  const totalItems = live?.totalItems;

  return (
    <Panel>
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        Analyzing your backlog
      </p>
      {/* Plain text, not a heading: the page header already renders the
          goal as its h1 (a11y pass: duplicated heading). */}
      <p className="mt-1 font-display text-headline-md text-on-surface">{goal}</p>
      <p className="mt-2 max-w-2xl font-plan-sans text-body-sm text-on-surface-variant">
        You can leave this page — the analysis keeps running and will be here
        when you return.
      </p>

      <ol aria-live="polite" className="mt-stack-md flex flex-col gap-3">
        {STEPS.map((step, index) => {
          const state = finished
            ? "done"
            : index < activeIndex
              ? "done"
              : index === activeIndex
                ? "active"
                : "upcoming";
          const showItemCounter =
            step.key === "structure" &&
            state === "active" &&
            live?.stage === "profiling_work" &&
            live.profiledCount !== undefined &&
            live.totalItems !== undefined;
          return (
            <li key={step.key} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                  state === "done"
                    ? "border-gold bg-gold text-black"
                    : state === "active"
                      ? "border-gold text-gold"
                      : "border-outline-variant text-on-surface-variant"
                }`}
              >
                {state === "done" ? (
                  "✓"
                ) : state === "active" ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-gold" />
                ) : null}
              </span>
              <div>
                <p
                  className={`font-plan-sans text-body-md ${
                    state === "upcoming" ? "text-on-surface-variant" : "text-on-surface"
                  }`}
                >
                  {step.label}
                  {state === "done" ? <span className="sr-only"> — done</span> : null}
                  {state === "active" ? <span className="sr-only"> — in progress</span> : null}
                </p>
                {step.key === "structure" && state === "active" ? (
                  <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
                    Reading and structuring the backlog is usually the longest
                    step.
                  </p>
                ) : null}
                {showItemCounter ? (
                  <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
                    Understanding each work item ({live?.profiledCount} of {live?.totalItems})
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {completionNote ? (
        <p aria-live="polite" className="mt-stack-sm font-plan-sans text-body-sm text-gold">
          {completionNote}
        </p>
      ) : null}
      <p className="mt-stack-md font-plan-sans text-body-sm text-on-surface-variant">
        {startedAt ? `Elapsed ${formatElapsed(startedAt, now)}` : null}
        {totalItems !== undefined && totalItems >= 12
          ? " · Larger backlogs take a few minutes."
          : null}
      </p>
    </Panel>
  );
}
