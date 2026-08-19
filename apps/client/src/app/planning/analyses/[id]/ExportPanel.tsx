"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ReportFormat } from "@cba/contracts";

import { Banner, Button, ErrorBanner, FormField, Select } from "@/components/planning/ui";

import { initialExportActionState } from "./action-state";
import { exportAction } from "./actions";

/**
 * Export is gated by the human-review requirement server-side: the export
 * endpoint returns `CONFLICT` with `details.reason === "review_required"`
 * when the recommendation still needs review/override. That renders as an
 * honest domain banner (audit BL-01): it says a reviewer/admin must approve
 * first — never the generic "Conflict" copy — and its CTA depends on the
 * viewer's permission: reviewers jump to the review panel on this page;
 * everyone else gets the review queue (a real navigation, not a dead
 * in-page anchor to a panel their role cannot see).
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

/** data: URI so the exported artifact downloads as a real file (BL-05). */
function downloadHref(content: string, format: ReportFormat): string {
  const mime = format === "json" ? "application/json" : "text/markdown";
  return `data:${mime};charset=utf-8,${encodeURIComponent(content)}`;
}

export function ExportPanel({
  analysisId,
  canReview,
  reviewPending = false,
}: {
  analysisId: string;
  /** Whether the viewer's role can record review decisions. */
  canReview: boolean;
  /** True while the analysis still needs review approval: export is
   *  disclosed as locked upfront instead of enabled-then-error. */
  reviewPending?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(exportAction, initialExportActionState);
  const [format, setFormat] = useState<ReportFormat>("markdown");
  const [announcement, setAnnouncement] = useState("");
  const downloadRef = useRef<HTMLAnchorElement>(null);

  const reviewRequired = isReviewRequiredConflict(state.formError);
  const exportDate = new Date().toISOString().slice(0, 10);

  // Completion feedback (audit 07-accessibility-16, mirroring the BL-13
  // recompute pattern): the submit button disables while pending, dropping
  // focus to <body> — so on success, focus moves to the download link (the
  // actionable outcome) and a polite live region announces it.
  useEffect(() => {
    if (state.status !== "success" || !state.content) return;
    downloadRef.current?.focus();
    setAnnouncement("Report exported — download link available. The report is also kept in Reports.");
  }, [state]);

  return (
    <div>
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Export the current recommendation as a decision brief with its
        approval trail, assumptions, costs, and timeline.
      </p>

      {reviewRequired && state.formError ? (
        <ErrorBanner
          error={state.formError}
          title="Export blocked pending review"
          description={
            canReview
              ? "A reviewer must approve this analysis before the report can be exported. You can record the decision in the Review panel below."
              : "A reviewer or admin must approve this analysis before the report can be exported. Your role cannot record that decision — the review queue shows what is awaiting them."
          }
          actionHref={canReview ? "#review-panel" : "/planning/reviews"}
          actionLabel={canReview ? "Go to review" : "Open review queue"}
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

        <div className="flex flex-wrap items-center gap-stack-sm">
          <Button type="submit" variant="secondary" pending={isPending} disabled={reviewPending}>
            Export report
          </Button>
          {reviewPending ? (
            <p className="font-plan-sans text-body-sm text-on-surface-variant">
              Export unlocks once a reviewer approves this analysis.
            </p>
          ) : null}
          {/* Polite announcer for submit/completion (07-accessibility-16);
              the success Banner below is role="note" and silent in AT. */}
          <p aria-live="polite" className="font-plan-sans text-body-sm text-on-surface-variant">
            {isPending ? "Exporting — assembling the decision brief…" : null}
          </p>
        </div>
      </form>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {state.status === "success" && state.content ? (
        <div className="mt-stack-md">
          <Banner>
            Report exported. Download it below — it is also kept in{" "}
            <a href="/planning/reports" className="text-gold underline-offset-4 hover:underline">
              Reports
            </a>{" "}
            for later retrieval.
          </Banner>
          <a
            ref={downloadRef}
            href={downloadHref(state.content, state.format ?? "markdown")}
            download={`decision-brief-${exportDate}.${state.format === "json" ? "json" : "md"}`}
            className="inline-flex items-center rounded-plan border border-gold px-4 py-2 font-plan-sans text-label-caps uppercase tracking-widest text-gold transition-colors hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Download {state.format === "json" ? ".json" : ".md"} file
          </a>
        </div>
      ) : null}
    </div>
  );
}
