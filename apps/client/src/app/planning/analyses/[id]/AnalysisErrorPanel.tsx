"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AnalysisError } from "@cba/contracts";

import { Button, Panel } from "@/components/planning/ui";

import { retryAnalysisAction } from "./progress-actions";

/**
 * Terminal-failure state for a run. The message is already customer-safe
 * (mapped server-side from the typed LLM errors); this panel's job is the
 * next actions — retry (input is stored server-side) or edit inputs — and
 * NOT rendering any half-valid result sections.
 */
export function AnalysisErrorPanel({
  analysisId,
  error,
  canRetry,
}: {
  analysisId: string;
  error: AnalysisError;
  canRetry: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [retryMessage, setRetryMessage] = useState<string | null>(null);

  const retry = () => {
    startTransition(async () => {
      const result = await retryAnalysisAction(analysisId);
      if (!result.ok) {
        setRetryMessage(result.message ?? "The retry could not be started. Try again.");
        return;
      }
      setRetryMessage(null);
      router.refresh();
    });
  };

  return (
    <Panel>
      <h2 className="font-display text-headline-md text-on-surface">
        The analysis couldn&apos;t finish
      </h2>
      <p className="mt-2 max-w-2xl font-plan-sans text-body-md text-on-surface">
        {error.message}
      </p>
      <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
        Your input is saved — nothing you entered was lost.
      </p>
      {retryMessage ? (
        <p role="alert" className="mt-2 font-plan-sans text-body-sm text-rose">
          {retryMessage}
        </p>
      ) : null}
      <div className="mt-stack-md flex flex-wrap items-center gap-stack-sm">
        {canRetry && error.retryable ? (
          <Button variant="primary" onClick={retry} pending={pending}>
            {pending ? "Retrying…" : "Retry analysis"}
          </Button>
        ) : null}
        <Link
          href={`/planning/analyses/new?from=${encodeURIComponent(analysisId)}`}
          className="font-plan-sans text-body-sm text-gold underline underline-offset-4"
        >
          Edit inputs
        </Link>
      </div>
    </Panel>
  );
}
