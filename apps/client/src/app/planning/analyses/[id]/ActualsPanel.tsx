"use client";

import { useActionState, useState } from "react";

import {
  Banner,
  Button,
  Checkbox,
  ErrorBanner,
  FormField,
  Input,
  Select,
  Textarea,
  WarningList,
} from "@/components/planning/ui";

import { initialOutcomeActionState } from "./action-state";
import { logOutcomeAction } from "./actions";

const STATUS_OPTIONS = [
  { value: "delivered", label: "Delivered" },
  { value: "partially_delivered", label: "Partially delivered" },
  { value: "abandoned", label: "Abandoned" },
];

const DEADLINE_OPTIONS = [
  { value: "", label: "Unknown" },
  { value: "true", label: "Met" },
  { value: "false", label: "Missed" },
];

/**
 * Log what actually happened against this plan. Honest scope (calibration
 * trust pass): outcomes feed the forecast-accuracy report and, with enough
 * of them, a deterministic proposed correction that a human approves —
 * nothing here silently changes future estimates.
 */
export function ActualsPanel({
  analysisId,
  planOptions,
  packetOptions,
  hasExistingOutcome,
  reviewPending = false,
}: {
  analysisId: string;
  /** Stored candidate plans of this analysis, by display name. */
  planOptions: Array<{ value: string; label: string }>;
  /** The analysis's work packets, for the undelivered-items list. */
  packetOptions: Array<{ id: string; label: string }>;
  /** True when this analysis already has at least one logged outcome. */
  hasExistingOutcome: boolean;
  /** True while the analysis still awaits review (form stays available). */
  reviewPending?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(logOutcomeAction, initialOutcomeActionState);
  const [status, setStatus] = useState("delivered");
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <div>
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        When the work is done, log what actually happened. Outcomes feed the
        forecast-accuracy report and, once enough are logged, a proposed
        effort correction that a human approves before it applies to future
        analyses.
      </p>
      {reviewPending ? (
        <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Usually filled after the plan is adopted and work has begun.
        </p>
      ) : null}

      {hasExistingOutcome ? (
        <WarningList
          warnings={[
            "An outcome is already logged; logging again supersedes it for calibration.",
          ]}
        />
      ) : null}

      {state.formError ? <ErrorBanner error={state.formError} /> : null}

      {state.status === "success" ? (
        <Banner>
          Outcome logged. It now appears in the forecast-accuracy report; for
          calibration, the latest record for an analysis supersedes earlier
          ones.
        </Banner>
      ) : (
        <form action={formAction} className="flex flex-col gap-stack-md">
          <input type="hidden" name="analysisId" value={analysisId} />

          {/* PRIMARY fields only (rescue pass 2): what an engineering
              leader can reasonably confirm — scope, plan followed, totals,
              deadline. Instrumented detail lives in the optional breakdown
              below; presentation only, payload field names unchanged. */}
          <div className="grid gap-stack-md md:grid-cols-2">
            <FormField
              label="What scope was delivered?"
              htmlFor="outcome-status"
              hint="Partially delivered opens a checklist of undelivered items below."
            >
              <Select
                id="outcome-status"
                name="status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Was the adopted plan actually followed?"
              htmlFor="outcome-executedPlanId"
              hint="Keep the default if you executed the adopted plan; otherwise pick the plan you actually ran."
            >
              <Select id="outcome-executedPlanId" name="executedPlanId" defaultValue="">
                <option value="">Yes — the adopted plan</option>
                {planOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Total actual cost (USD)"
              htmlFor="actualCostUsd"
              hint="All-in: labor + AI/provider spend + contractors. Leave blank if unknown — an unknown cost is honest; an invented one corrupts calibration."
              error={fieldErrors?.actualCostUsd}
            >
              <Input
                id="actualCostUsd"
                name="actualCostUsd"
                type="number"
                min="0"
                step="any"
                aria-invalid={fieldErrors?.actualCostUsd ? true : undefined}
              />
            </FormField>

            <FormField
              label="Total actual effort (person-hours)"
              htmlFor="actualTimeHours"
              hint="Everyone's hours combined — including AI supervision and review time — not elapsed calendar time."
              error={fieldErrors?.actualTimeHours}
            >
              <Input
                id="actualTimeHours"
                name="actualTimeHours"
                type="number"
                min="0"
                step="any"
                required
                aria-invalid={fieldErrors?.actualTimeHours ? true : undefined}
              />
            </FormField>

            <FormField
              label="When was it completed?"
              htmlFor="outcome-deadlineMet"
              hint="Relative to the plan's deadline. (Exact completion dates arrive with automated tracking.)"
            >
              <Select id="outcome-deadlineMet" name="deadlineMet" defaultValue="">
                {DEADLINE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <details className="rounded-plan-lg border border-outline-variant/60 p-stack-sm">
            <summary className="cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              Detailed breakdown (optional) — supervision, review, rework, unplanned work, AI spend
            </summary>
            <div className="mt-stack-sm grid gap-stack-md md:grid-cols-2">
              <FormField
                label="AI supervision hours"
                htmlFor="actualSupervisionHours"
                hint="Time spent directing, checking, and correcting AI-assisted work (excluding formal review)."
                error={fieldErrors?.actualSupervisionHours}
              >
                <Input
                  id="actualSupervisionHours"
                  name="actualSupervisionHours"
                  type="number"
                  min="0"
                  step="any"
                />
              </FormField>

              <FormField
                label="Review hours"
                htmlFor="actualReviewHours"
                hint="Time reviewing code, designs, tests, security, or AI-generated work."
                error={fieldErrors?.actualReviewHours}
              >
                <Input
                  id="actualReviewHours"
                  name="actualReviewHours"
                  type="number"
                  min="0"
                  step="any"
                />
              </FormField>

              <FormField
                label="Rework hours"
                htmlFor="actualReworkHours"
                hint="Time correcting or rebuilding work that had already been considered complete."
                error={fieldErrors?.actualReworkHours}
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
                label="Unplanned work hours"
                htmlFor="unplannedHours"
                hint="Bugs, incidents, scope additions, and other work not included in the original plan (excluded from the calibration comparison)."
                error={fieldErrors?.unplannedHours}
              >
                <Input
                  id="unplannedHours"
                  name="unplannedHours"
                  type="number"
                  min="0"
                  step="any"
                />
              </FormField>

              <FormField
                label="AI provider spend (USD)"
                htmlFor="actualAiSpendUsd"
                hint="Metered/billed AI provider cost, if known."
                error={fieldErrors?.actualAiSpendUsd}
              >
                <Input
                  id="actualAiSpendUsd"
                  name="actualAiSpendUsd"
                  type="number"
                  min="0"
                  step="any"
                />
              </FormField>
            </div>
          </details>

          {status === "partially_delivered" && packetOptions.length > 0 ? (
            <fieldset className="flex flex-col gap-2 rounded-plan-lg border border-outline-variant p-stack-sm">
              <legend className="px-1 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Undelivered items
              </legend>
              <p className="font-plan-sans text-body-sm text-on-surface-variant">
                Tick the planned items that were NOT delivered, so
                predicted-vs-actual comparisons cover only the delivered
                scope.
              </p>
              {packetOptions.map((packet) => (
                <label
                  key={packet.id}
                  className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface"
                >
                  <Checkbox name="undeliveredPacketIds" value={packet.id} />
                  {packet.label}
                </label>
              ))}
            </fieldset>
          ) : null}

          <FormField
            label="Scope changes or exceptional events — optional"
            htmlFor="outcome-notes"
            hint="Vendor delays, major scope changes, incidents, staffing changes, customer-requested postponements."
          >
            <Textarea id="outcome-notes" name="notes" rows={3} maxLength={4000} />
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
