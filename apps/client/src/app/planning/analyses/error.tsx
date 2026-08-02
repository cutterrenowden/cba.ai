"use client";

import Link from "next/link";

import { Button, Panel, PlanningPageHeader } from "@/components/planning/ui";

/**
 * Error boundary for the analyses list and any analyses route without a
 * closer one. Renders inside `analyses/layout.tsx`, so the ARCHITECT header
 * and primary nav survive. Framework internals are never printed.
 */
export default function AnalysesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader eyebrow="Planning" title="This page couldn't be loaded" />
      <div className="py-stack-lg">
        <Panel>
          <p className="max-w-2xl font-plan-sans text-body-md text-on-surface">
            Something went wrong on our side while loading your analyses.
            Nothing was changed or lost.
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
            <Link
              href="/dashboard"
              className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
            >
              Go to dashboard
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
