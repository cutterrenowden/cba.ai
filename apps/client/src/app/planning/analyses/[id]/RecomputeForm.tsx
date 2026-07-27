"use client";

import { useActionState } from "react";

import { Button, ErrorBanner, FormField, Input, Panel, Select } from "@/components/planning/ui";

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
 */
export function RecomputeForm({ analysisId }: { analysisId: string }) {
  const [state, formAction, isPending] = useActionState(recomputeAction, initialRecomputeActionState);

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

          {state.formError ? <ErrorBanner error={state.formError} /> : null}

          <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-3">
            <NumberField name="laborRateMultiplier" label="Labor rate multiplier" step="0.01" />
            <NumberField name="effortMultiplier" label="Effort multiplier" step="0.01" />
            <NumberField name="aiSuitabilityMultiplier" label="AI suitability multiplier" step="0.01" />
            <NumberField name="aiPriceMultiplier" label="AI price multiplier" step="0.01" />
            <NumberField name="reviewerCapacityMultiplier" label="Reviewer capacity multiplier" step="0.01" />
            <NumberField name="mentorCapacityMultiplier" label="Mentor capacity multiplier" step="0.01" />
            <NumberField name="uncertaintyMultiplier" label="Uncertainty multiplier" step="0.01" />
            <NumberField name="scopePct" label="Scope (0-1)" step="0.01" max={1} />
            <NumberField name="budgetUsd" label="Budget (USD)" step="1" />
            <NumberField name="deadlineWeeks" label="Deadline (weeks)" step="0.1" />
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

          <div>
            <Button type="submit" variant="secondary" pending={isPending}>
              Recompute
            </Button>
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
}: {
  name: string;
  label: string;
  step?: string;
  max?: number;
}) {
  return (
    <FormField label={label} htmlFor={`recompute-${name}`} className="mb-0">
      <Input id={`recompute-${name}`} name={name} type="number" step={step} max={max} placeholder="Unchanged" />
    </FormField>
  );
}
