"use client";

import Link from "next/link";

import { Button, Panel, PlanningPageHeader } from "@/components/planning/ui";

/**
 * Route-level error boundary for a single analysis (evaluator panel P1:
 * when this route threw, the customer got a raw framework error object as
 * the page body — no shell, no navigation, no way back, and internal text
 * such as "Jest worker encountered 2 child process exceptions" printed
 * verbatim).
 *
 * It renders INSIDE `analyses/layout.tsx`, so the ARCHITECT header and the
 * primary nav survive the failure. `error.message` is deliberately never
 * printed: framework and worker messages are internal detail. The opaque
 * `digest` is shown instead — it is the id support needs and carries no
 * internals.
 */
export default function AnalysisDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="This analysis couldn't be loaded"
        actions={
          <Link
            href="/planning/analyses"
            className="font-plan-sans text-label-caps uppercase tracking-widest text-gold underline-offset-4 hover:underline"
          >
            Back to analyses
          </Link>
        }
      />
      <div className="py-stack-lg">
        <Panel>
          <p className="max-w-2xl font-plan-sans text-body-md text-on-surface">
            Something went wrong while loading this analysis. The problem is on
            our side, not with anything you entered.
          </p>
          <p className="mt-2 max-w-2xl font-plan-sans text-body-sm text-on-surface-variant">
            Nothing was changed or lost — the analysis and its results are still
            stored. Trying again often resolves it.
          </p>
          <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm">
            <Button variant="primary" onClick={reset}>
              Retry
            </Button>
            <Link
              href="/planning/analyses"
              className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
            >
              Back to analyses
            </Link>
          </div>
          {error.digest ? (
            <p className="mt-stack-md font-plan-sans text-body-sm text-on-surface-variant">
              If you contact support, quote reference{" "}
              <span className="font-mono">{error.digest}</span>.
            </p>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
