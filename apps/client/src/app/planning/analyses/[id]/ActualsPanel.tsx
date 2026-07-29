"use client";

import { useActionState } from "react";

import { Banner, Button, ErrorBanner, FormField, Input, Textarea } from "@/components/planning/ui";

import { initialOutcomeActionState } from "./action-state";
import { logOutcomeAction } from "./actions";

/**
 * Log what actually happened against this plan. Every sample tightens the
 * predicted-vs-actual calibration the engine applies to future analyses -
 * assumptions on new analyses show whether they are calibrated or defaults.
 */
export function ActualsPanel({ analysisId }: { analysisId: string }) {
  const [state, formAction, isPending] = useActionState(logOutcomeAction, initialOutcomeActionState);

  return (
    <div>
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        When the work is done, log the actuals. The engine compares them with
        what it predicted and calibrates future effort and rework estimates —
        each analysis labels which of its assumptions are calibrated versus
        defaults.
      </p>

      {state.formError ? <ErrorBanner error={state.formError} /> : null}

      {state.status === "success" ? (
        <Banner>
          Outcome logged. Future analyses will include this sample in their
          calibration window.
        </Banner>
      ) : (
        <form action={formAction} className="flex flex-col gap-stack-md">
          <input type="hidden" name="analysisId" value={analysisId} />

          <div className="grid gap-stack-md md:grid-cols-2">
            <FormField label="Actual cost (USD)" htmlFor="actualCostUsd">
              <Input
                id="actualCostUsd"
                name="actualCostUsd"
                type="number"
                min="0"
                step="any"
                required
              />
            </FormField>
            <FormField label="Actual delivery hours" htmlFor="actualTimeHours">
              <Input
                id="actualTimeHours"
                name="actualTimeHours"
                type="number"
                min="1"
                step="any"
                required
              />
            </FormField>
            <FormField
              label="Rework hours (optional)"
              htmlFor="actualReworkHours"
            >
              <Input
                id="actualReworkHours"
                name="actualReworkHours"
                type="number"
                min="0"
                step="any"
              />
            </FormField>
            <FormField
              label="Review hours (optional)"
              htmlFor="actualReviewHours"
            >
              <Input
                id="actualReviewHours"
                name="actualReviewHours"
                type="number"
                min="0"
                step="any"
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface">
            <input type="checkbox" name="deadlineMet" className="h-4 w-4 accent-[rgb(var(--color-gold))]" />
            The deadline was met
          </label>

          <FormField label="Notes (optional)" htmlFor="outcome-notes">
            <Textarea id="outcome-notes" name="notes" rows={3} />
          </FormField>

          <div>
            <Button type="submit" variant="secondary" pending={isPending}>
              Log outcome
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
