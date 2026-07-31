"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ReviewDecisionSummary, ReviewStatus } from "@cba/contracts";

import {
  Banner,
  Button,
  ErrorBanner,
  FormField,
  Input,
  Panel,
  RadioGroup,
  ReviewStatusChip,
  Select,
  Textarea,
} from "@/components/planning/ui";

import { initialReviewActionState } from "./action-state";
import { reviewAction } from "./actions";

const DECISION_OPTIONS = [
  { value: "approve", label: "Approve" },
  { value: "reject", label: "Reject" },
  { value: "override", label: "Override with a different option" },
  { value: "request_info", label: "Request more information" },
];

/**
 * Defined reason-code vocabulary (audit BL-24). "Other" opens a free-text
 * field so nothing is ever forced into a wrong category; the recorded value
 * stays machine-readable either way.
 */
const REASON_CODE_OPTIONS = [
  { value: "capacity_confirmed", label: "Capacity confirmed" },
  { value: "costs_outdated", label: "Costs outdated" },
  { value: "assumptions_disputed", label: "Assumptions disputed" },
  { value: "deadline_risk", label: "Deadline risk" },
  { value: "policy_exception", label: "Policy exception" },
  { value: "scope_changed", label: "Scope changed" },
  { value: "other", label: "Other (describe below)" },
];

const DECISION_PAST_TENSE: Record<string, string> = {
  approve: "Approved",
  reject: "Rejected",
  override: "Overridden",
  request_info: "Information requested",
};

function formatDecisionDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * The review decision surface (audit BL-24/BL-25): shows the latest
 * recorded decision (who, when, why) above any form; once an analysis is
 * decided, a fresh decision requires the explicit "Record a superseding
 * decision" affordance — the default state after approval is not an enabled
 * blank Approve form. Superseding decisions append to the audit log as
 * designed.
 */
export function ReviewPanel({
  analysisId,
  reviewStatus,
  latestDecision,
  scenarioOptions,
  confirmBeforeApproval = [],
}: {
  analysisId: string;
  reviewStatus: ReviewStatus;
  /** Latest recorded decision with attribution; null when undecided. */
  latestDecision: ReviewDecisionSummary | null;
  /** This analysis's candidate plans, by display name (override picker). */
  scenarioOptions: Array<{ value: string; label: string }>;
  /**
   * Evidence-model confirmations (1.6.0): the few inputs whose absence
   * makes the recommendation provisional. Shown to the person about to
   * decide; empty for grounded analyses.
   */
  confirmBeforeApproval?: string[];
}) {
  const [state, formAction, isPending] = useActionState(reviewAction, initialReviewActionState);
  const [decision, setDecision] = useState("approve");
  const [reasonCode, setReasonCode] = useState(REASON_CODE_OPTIONS[0].value);
  const [supersedeOpen, setSupersedeOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const confirmationRef = useRef<HTMLDivElement>(null);

  const currentStatus = state.status === "success" && state.reviewStatus ? state.reviewStatus : reviewStatus;
  const decided = ["approved", "rejected", "overridden"].includes(currentStatus);
  const formVisible = !decided || supersedeOpen;

  // Completion feedback (audit 07-accessibility-16, mirroring the BL-13
  // recompute pattern): the submit button disables itself while pending,
  // which drops browser focus to <body> when the form is replaced — so on
  // success, focus moves to the confirmation banner and a polite live
  // region announces the outcome that role="note" banners never voice.
  useEffect(() => {
    if (state.status !== "success") return;
    setSupersedeOpen(false);
    confirmationRef.current?.focus();
    setAnnouncement("Review decision recorded — the analysis's review status has been updated.");
  }, [state]);

  return (
    <div id="review-panel" className="scroll-mt-4">
      <Panel title="Review">
        <div className="mb-stack-sm flex items-center gap-2">
          <span className="font-plan-sans text-body-sm text-on-surface-variant">Current status:</span>
          <ReviewStatusChip status={currentStatus} />
        </div>

        {!decided && confirmBeforeApproval.length > 0 ? (
          <div className="mb-stack-md font-plan-sans text-body-sm text-on-surface-variant">
            <p className="text-on-surface">Before approving, confirm:</p>
            <ul className="mt-1 list-disc pl-5">
              {confirmBeforeApproval.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {latestDecision ? (
          <div className="mb-stack-md rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3">
            <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
              Latest decision
            </p>
            <p className="mt-1 font-plan-sans text-body-md text-on-surface">
              {DECISION_PAST_TENSE[latestDecision.decision] ?? latestDecision.decision} by{" "}
              {latestDecision.decidedByName} on {formatDecisionDate(latestDecision.decidedAt)} — reason:{" "}
              {latestDecision.reasonCode.replaceAll("_", " ")}
            </p>
            <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
              {latestDecision.reason}
            </p>
            {latestDecision.selectedOption ? (
              <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
                Adopted option: {latestDecision.selectedOption}
              </p>
            ) : null}
          </div>
        ) : null}

        {state.status === "success" ? (
          <div ref={confirmationRef} tabIndex={-1} className="scroll-mt-4 focus:outline-none">
            <Banner>Review decision recorded. The analysis&apos;s review status has been updated.</Banner>
          </div>
        ) : null}
        {state.formError ? <ErrorBanner error={state.formError} /> : null}
        {/* Polite announcer for submit/completion (07-accessibility-16); the
            visible Banner above is role="note" and stays silent in AT. */}
        <p aria-live="polite" className="sr-only">
          {isPending ? "Recording decision — updating review status…" : announcement}
        </p>

        {!formVisible ? (
          <div className="flex flex-col items-start gap-stack-sm">
            <p className="font-plan-sans text-body-sm text-on-surface-variant">
              This analysis already has a recorded decision. A new decision
              supersedes it and is appended to the audit log.
            </p>
            <Button type="button" variant="secondary" onClick={() => setSupersedeOpen(true)}>
              Record a superseding decision
            </Button>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-stack-md">
            <input type="hidden" name="analysisId" value={analysisId} />

            {decided ? (
              <p className="font-plan-sans text-body-sm text-gold">
                Recording a superseding decision — the previous decision stays
                in the audit history.
              </p>
            ) : null}

            {/* fieldset/legend names the radio group programmatically
                (07-accessibility-17): AT reads "Decision" with the radios. */}
            <FormField>
              <RadioGroup
                name="decision"
                legend="Decision"
                options={DECISION_OPTIONS}
                value={decision}
                onChange={setDecision}
              />
            </FormField>

            <FormField
              label="Reason code"
              htmlFor="review-reasonCode"
              hint="Category recorded with the decision for reporting and audit."
            >
              <Select
                id="review-reasonCode"
                name="reasonCode"
                value={reasonCode}
                onChange={(event) => setReasonCode(event.target.value)}
              >
                {REASON_CODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>

            {reasonCode === "other" ? (
              <FormField
                label="Custom reason code"
                htmlFor="review-reasonCodeOther"
                hint="Short category of your own, recorded verbatim."
              >
                <Input id="review-reasonCodeOther" name="reasonCodeOther" required maxLength={100} />
              </FormField>
            ) : null}

            <FormField label="Reason" htmlFor="review-reason" hint="Free-text explanation recorded in the audit log.">
              <Textarea id="review-reason" name="reason" rows={4} required maxLength={5000} />
            </FormField>

            {decision === "override" ? (
              <FormField
                label="Selected option"
                htmlFor="review-selectedOption"
                hint="The plan to adopt instead of the engine's recommendation."
              >
                <Select id="review-selectedOption" name="selectedOption" required defaultValue="">
                  <option value="" disabled>
                    Choose a scenario…
                  </option>
                  {scenarioOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}

            <div className="flex items-center gap-stack-sm">
              <Button type="submit" variant="primary" pending={isPending}>
                Submit review
              </Button>
              {decided && supersedeOpen ? (
                <Button type="button" variant="secondary" onClick={() => setSupersedeOpen(false)}>
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
}
