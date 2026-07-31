"use client";

import { useActionState, useState } from "react";

import { Button, ErrorBanner } from "@/components/planning/ui";
import { DELETION_COPY } from "@/lib/deletion-copy";

import {
  deleteAnalysisAction,
  type DeleteAnalysisActionState,
} from "./actions";

const IDLE: DeleteAnalysisActionState = { status: "idle" };

/**
 * Two-step delete for one analysis. On success the action redirects to the
 * analyses list, so this component only ever renders the idle/confirm/error
 * states.
 */
export function DeleteAnalysisButton({ analysisId }: { analysisId: string }) {
  const [state, action, pending] = useActionState(deleteAnalysisAction, IDLE);
  const [confirming, setConfirming] = useState(false);

  return (
    <div>
      <p className="font-plan-sans text-body-sm text-on-surface-variant">
        {DELETION_COPY.analysis} This cannot be undone.
      </p>
      <p className="mb-stack-sm mt-1 font-plan-sans text-body-sm text-on-surface-variant">
        {DELETION_COPY.backups}
      </p>
      {state.status === "error" ? (
        <ErrorBanner
          error={{ code: "VALIDATION_ERROR", message: state.message, retryable: false }}
        />
      ) : null}
      <form
        action={action}
        onSubmit={(event) => {
          if (!confirming) {
            event.preventDefault();
            setConfirming(true);
          }
        }}
      >
        <input type="hidden" name="analysisId" value={analysisId} />
        <Button type="submit" variant="danger" pending={pending}>
          {confirming ? "Confirm delete analysis" : "Delete analysis"}
        </Button>
        {confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="ml-3 font-plan-sans text-body-sm text-on-surface-variant underline-offset-4 hover:underline"
          >
            Cancel
          </button>
        ) : null}
      </form>
    </div>
  );
}
