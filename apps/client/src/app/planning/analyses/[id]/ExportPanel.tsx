"use client";

import { useActionState, useState } from "react";
import type { ReportFormat } from "@cba/contracts";

import { Banner, Button, ErrorBanner, FormField, Select } from "@/components/planning/ui";

import { initialExportActionState } from "./action-state";
import { exportAction } from "./actions";

/**
 * Export is gated by the human-review requirement server-side: the export
 * endpoint returns `CONFLICT` with `details.reason === "review_required"`
 * when the recommendation still needs review/override. That maps to an
 * inline banner linking down to the Review panel (`#review-panel`) rather
 * than a generic error, per docs/frontend-integration/README.md section 9.
 */
function isReviewRequiredConflict(error: { code: string; details?: unknown } | undefined): boolean {
  if (!error || error.code !== "CONFLICT") return false;
  const details = error.details;
  return (
    typeof details === "object" &&
    details !== null &&
    "reason" in details &&
    (details as { reason: unknown }).reason === "review_required"
  );
}

export function ExportPanel({ analysisId }: { analysisId: string }) {
  const [state, formAction, isPending] = useActionState(exportAction, initialExportActionState);
  const [format, setFormat] = useState<ReportFormat>("markdown");

  const reviewRequired = isReviewRequiredConflict(state.formError);

  return (
    <div>
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Export the current recommendation with its assumptions, costs, and
        timeline.
      </p>

      {reviewRequired && state.formError ? (
        <ErrorBanner
          error={state.formError}
          actionHref="#review-panel"
          actionLabel="Go to review"
        />
      ) : state.formError ? (
        <ErrorBanner error={state.formError} />
      ) : null}

      <form action={formAction} className="flex flex-col gap-stack-md">
        <input type="hidden" name="analysisId" value={analysisId} />

        <FormField label="Format" htmlFor="export-format" className="max-w-xs">
          <Select
            id="export-format"
            name="format"
            value={format}
            onChange={(event) => setFormat(event.target.value as ReportFormat)}
          >
            <option value="markdown">Markdown</option>
            <option value="json">JSON</option>
          </Select>
        </FormField>

        <div>
          <Button type="submit" variant="secondary" pending={isPending}>
            Export report
          </Button>
        </div>
      </form>

      {state.status === "success" && state.content ? (
        <div className="mt-stack-md">
          <Banner>
            Report exported successfully. It now also appears in{" "}
            <a href="/planning/reports" className="text-gold underline-offset-4 hover:underline">
              Reports
            </a>
            .
          </Banner>
          <pre className="mt-stack-sm max-h-96 overflow-auto whitespace-pre-wrap rounded-plan-lg border border-outline-variant bg-background p-stack-sm font-plan-sans text-body-sm text-on-surface">
            {state.content}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
