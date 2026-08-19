"use client";

import Link from "next/link";

import { Button, Panel } from "@/components/planning/ui";

/**
 * Segment-level boundary for `/planning/**` routes that have no closer one
 * (and for failures in the analyses layout itself, which the analyses
 * boundary cannot catch). The planning layout paints only a background —
 * `AppShell` is rendered per page and needs a session this boundary cannot
 * resolve — so this carries its own branded header with the two
 * destinations that always work. Framework internals are never printed.
 */
export default function PlanningError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <header className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex max-w-container-max flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 sm:px-6">
          <Link href="/dashboard" className="font-display text-headline-md tracking-wide text-on-surface hover:text-gold">
            ARCHITECT
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-x-5">
            <Link
              href="/dashboard"
              className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
            >
              Dashboard
            </Link>
            <Link
              href="/planning/analyses"
              className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant hover:text-gold"
            >
              Analyses
            </Link>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-container-max px-5 py-stack-lg focus:outline-none sm:px-6">
        <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">Planning</p>
        <h1 className="mt-2 font-display text-headline-lg text-on-surface">
          This page couldn&apos;t be loaded
        </h1>
        <div className="mt-stack-md">
          <Panel>
            <p className="max-w-2xl font-plan-sans text-body-md text-on-surface">
              Something went wrong on our side. Nothing you entered was changed
              or lost, and trying again often resolves it.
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
      </main>
    </div>
  );
}
