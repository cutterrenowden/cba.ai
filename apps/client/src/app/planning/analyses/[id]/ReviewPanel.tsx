"use client";

import { useActionState, useState } from "react";
import type { ReviewStatus } from "@cba/contracts";

import {
  Banner,
  Button,
  ErrorBanner,
  FormField,
  Input,
  Panel,
  RadioGroup,
  ReviewStatusChip,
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

export function ReviewPanel({
  analysisId,
  reviewStatus,
}: {
  analysisId: string;
  reviewStatus: ReviewStatus;
}) {
  const [state, formAction, isPending] = useActionState(reviewAction, initialReviewActionState);
  const [decision, setDecision] = useState("approve");

  const currentStatus = state.status === "success" && state.reviewStatus ? state.reviewStatus : reviewStatus;

  return (
    <div id="review-panel" className="scroll-mt-4">
      <Panel title="Review">
        <div className="mb-stack-sm flex items-center gap-2">
          <span className="font-plan-sans text-body-sm text-on-surface-variant">Current status:</span>
          <ReviewStatusChip status={currentStatus} />
        </div>

        {state.status === "success" ? (
          <Banner>Review decision recorded. The analysis&apos;s review status has been updated.</Banner>
        ) : null}
        {state.formError ? <ErrorBanner error={state.formError} /> : null}

        <form action={formAction} className="flex flex-col gap-stack-md">
          <input type="hidden" name="analysisId" value={analysisId} />

          <FormField label="Decision">
            <RadioGroup
              name="decision"
              options={DECISION_OPTIONS}
              value={decision}
              onChange={setDecision}
            />
          </FormField>

          <FormField
            label="Reason code"
            htmlFor="review-reasonCode"
            hint='Machine-readable category, e.g. "capacity_confirmed", "costs_outdated".'
          >
            <Input id="review-reasonCode" name="reasonCode" required maxLength={100} />
          </FormField>

          <FormField label="Reason" htmlFor="review-reason" hint="Free-text explanation recorded in the audit log.">
            <Textarea id="review-reason" name="reason" rows={4} required maxLength={5000} />
          </FormField>

          {decision === "override" ? (
            <FormField
              label="Selected option (plan or template id)"
              htmlFor="review-selectedOption"
              hint="Required when overriding: the plan/template id to adopt instead."
            >
              <Input id="review-selectedOption" name="selectedOption" required />
            </FormField>
          ) : null}

          <div>
            <Button type="submit" variant="primary" pending={isPending}>
              Submit review
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
