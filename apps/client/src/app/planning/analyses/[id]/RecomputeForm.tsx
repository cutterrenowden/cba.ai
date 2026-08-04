"use client";

import { useActionState, useEffect } from "react";

import {
  Button,
  ErrorBanner,
  fieldErrorId,
  FormField,
  Input,
  Panel,
  Select,
} from "@/components/planning/ui";

import { initialRecomputeActionState } from "./action-state";
import { recomputeAction } from "./actions";

/**
 * Overrides map 1:1 onto `RecomputeOverridesSchema` (packages/contracts/src/api.ts).
 * All fields are optional: leaving a field blank omits it from the request so
 * the engine falls back to the analysis's original inputs for that value.
 * Per the real route handler (`app/api/v1/analyses/[id]/recompute/route.ts`)
 * this returns a *new* analysis chained via `parentId` rather than mutating
 * the current one in place - the fixture-backed dev data source instead echoes
 * back the same id (or falls back to the `analysis-success` fixture for
 * unknown ids), so this form always redirects to the id in the response,
 * which is correct either way.
 *
 * The backlog interpretation is reused rather than re-derived; the copy below
 * describes that without characterising the whole outcome as deterministic,
 * since cost and duration are reported as ranges.
 *
 * Async feedback (audit BL-13/BL-33): a polite live region announces the
 * in-flight state; validation errors render adjacent to the field they name
 * with aria-invalid/aria-describedby, and focus moves to the first invalid
 * field. Completion is announced by the destination page (see
 * RecomputeArrival), which the action reaches via the #recomputed fragment.
 */

/** Field ids in visual order, for first-invalid focus (audit BL-33). */
const OVERRIDE_FIELDS = [
  "laborRateMultiplier",
  "effortMultiplier",
  "aiSuitabilityMultiplier",
  "aiPriceMultiplier",
  "reviewerCapacityMultiplier",
  "mentorCapacityMultiplier",
  "uncertaintyMultiplier",
  "scopePct",
  "budgetUsd",
  "deadlineWeeks",
] as const;

export function RecomputeForm({ analysisId }: { analysisId: string }) {
  const [state, formAction, isPending] = useActionState(recomputeAction, initialRecomputeActionState);
  const fieldErrors = state.fieldErrors ?? {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  useEffect(() => {
    if (!state.fieldErrors) return;
    const first = OVERRIDE_FIELDS.find((name) => state.fieldErrors?.[name]);
    if (first) document.getElementById(`recompute-${first}`)?.focus();
  }, [state]);

  return (
    <div id="recompute-form" className="scroll-mt-4">
      <Panel title="Recompute with overrides">
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          Adjust assumptions and create a new analysis version. Leave any field
          blank to keep its current value.
        </p>
        <p className="mb-stack-sm mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          The existing backlog interpretation will be reused while cost,
          capacity, timeline, and policy outcomes are recalculated.
        </p>
        <form action={formAction} className="flex flex-col gap-stack-md">
          <input type="hidden" name="analysisId" value={analysisId} />

          {/* Field errors already render at their fields; the generic
              banner only covers non-validation failures (audit BL-33). */}
          {state.formError && !hasFieldErrors ? <ErrorBanner error={state.formError} /> : null}

          <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-3">
            <NumberField name="laborRateMultiplier" label="Scale labor rates by" step="0.01" error={fieldErrors.laborRateMultiplier} />
            <NumberField name="effortMultiplier" label="Scale every effort estimate by" step="0.01" error={fieldErrors.effortMultiplier} />
            <NumberField name="aiSuitabilityMultiplier" label="Scale how much work AI can take by" step="0.01" error={fieldErrors.aiSuitabilityMultiplier} />
            <NumberField name="aiPriceMultiplier" label="Scale AI token prices by" step="0.01" error={fieldErrors.aiPriceMultiplier} />
            <NumberField name="reviewerCapacityMultiplier" label="Scale review capacity by" step="0.01" error={fieldErrors.reviewerCapacityMultiplier} />
            <NumberField name="mentorCapacityMultiplier" label="Scale mentoring capacity by" step="0.01" error={fieldErrors.mentorCapacityMultiplier} />
            <NumberField name="uncertaintyMultiplier" label="Widen every estimate range by" step="0.01" error={fieldErrors.uncertaintyMultiplier} />
            <NumberField name="scopePct" label="Scope (0-1)" step="0.01" max={1} error={fieldErrors.scopePct} />
            <NumberField name="budgetUsd" label="Budget (USD)" step="1" error={fieldErrors.budgetUsd} />
            <NumberField name="deadlineWeeks" label="Deadline (weeks)" step="0.1" error={fieldErrors.deadlineWeeks} />
            <FormField label="Risk tolerance" htmlFor="recompute-riskTolerance" className="mb-0">
              <Select id="recompute-riskTolerance" name="riskTolerance" defaultValue="">
                <option value="">Unchanged</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </FormField>
            <FormField label="AI tooling available" htmlFor="recompute-aiToolingAvailable" className="mb-0">
              <Select id="recompute-aiToolingAvailable" name="aiToolingAvailable" defaultValue="">
                <option value="">Unchanged</option>
                <option value="true">Available</option>
                <option value="false">Unavailable</option>
              </Select>
            </FormField>
          </div>

          <div className="flex flex-wrap items-center gap-stack-sm">
            <Button type="submit" variant="secondary" pending={isPending}>
              Recompute
            </Button>
            {/* Polite live region announcing the in-flight state (BL-13). */}
            <p aria-live="polite" className="font-plan-sans text-body-sm text-on-surface-variant">
              {isPending ? "Recomputing — creating a new analysis version…" : null}
            </p>
          </div>
        </form>
      </Panel>
    </div>
  );
}

function NumberField({
  name,
  label,
  step,
  max,
  error,
}: {
  name: string;
  label: string;
  step?: string;
  max?: number;
  error?: string;
}) {
  const id = `recompute-${name}`;
  return (
    <FormField label={label} htmlFor={id} className="mb-0" error={error}>
      <Input
        id={id}
        name={name}
        type="number"
        step={step}
        max={max}
        placeholder="Unchanged"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? fieldErrorId(id) : undefined}
      />
    </FormField>
  );
}
