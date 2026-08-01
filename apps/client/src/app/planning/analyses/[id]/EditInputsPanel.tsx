"use client";

import { useState, useTransition } from "react";

import { Button, FormField, Input, Panel, Select } from "@/components/planning/ui";

import { editInputsRecomputeAction } from "./questions-actions";

/**
 * Plain-language edit surface: the PRIMARY way to correct budget, deadline,
 * scope, review capacity, and rates after an analysis. Fields are
 * PREFILLED with the values this analysis actually used (rescue pass 2 —
 * "Unchanged" placeholders made customers guess what the current values
 * were), each names its source, and submitting recomputes only the fields
 * that actually changed. The expert multiplier form (RecomputeForm)
 * remains available under Advanced what-ifs.
 */

interface Props {
  analysisId: string;
  constraints: {
    budgetUsd: number | null;
    deadlineWeeks: number | null;
    riskTolerance?: "low" | "medium" | "high";
  } | null;
  reviewCapacityDeclared: boolean;
  /** Capacity facts this analysis was evaluated against (from the page). */
  capacityContext?: {
    reviewerHoursPerWeekAvailable: number;
    reviewCapacityDeclared: boolean;
    mentorHoursPerWeekAvailable: number;
    maxSupportedInterns: number;
    internLimitReason?: "mentor_capacity" | "work_volume";
  } | null;
}

/** Small muted provenance line under a field (rescue pass 2). */
function SourceLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
      Source: {children}
    </p>
  );
}

export function EditInputsPanel({
  analysisId,
  constraints,
  reviewCapacityDeclared,
  capacityContext,
}: Props) {
  // The values this analysis actually used — the diff baseline.
  const initialBudget = constraints?.budgetUsd != null ? String(constraints.budgetUsd) : "";
  const initialDeadline = constraints?.deadlineWeeks != null ? String(constraints.deadlineWeeks) : "";
  const capacityDeclared = capacityContext?.reviewCapacityDeclared ?? reviewCapacityDeclared;
  const initialReviewCapacity =
    capacityDeclared && capacityContext
      ? String(capacityContext.reviewerHoursPerWeekAvailable)
      : "";
  const initialRisk = constraints?.riskTolerance ?? "medium";

  const [budget, setBudget] = useState(initialBudget);
  const [deadline, setDeadline] = useState(initialDeadline);
  const [scope, setScope] = useState("");
  const [reviewCapacity, setReviewCapacity] = useState(initialReviewCapacity);
  const [rates, setRates] = useState("");
  const [risk, setRisk] = useState<string>(initialRisk);
  const [aiTooling, setAiTooling] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /**
   * Only fields the user actually CHANGED become overrides — prefilled
   * values resubmitted untouched must not spam the version lineage.
   */
  function buildInput() {
    const input: Parameters<typeof editInputsRecomputeAction>[1] = {};
    const numberChanged = (value: string, initial: string) => {
      if (value.trim() === "" || !Number.isFinite(Number(value))) return false;
      return initial === "" || Number(value) !== Number(initial);
    };
    if (numberChanged(budget, initialBudget)) input.budgetUsd = Number(budget);
    if (numberChanged(deadline, initialDeadline)) input.deadlineWeeks = Number(deadline);
    if (scope !== "") input.scopePct = Number(scope);
    if (numberChanged(reviewCapacity, initialReviewCapacity)) {
      input.reviewCapacityHoursPerWeek = Number(reviewCapacity);
    }
    if (rates !== "") input.laborRateMultiplier = Number(rates);
    if ((risk === "low" || risk === "medium" || risk === "high") && risk !== initialRisk) {
      input.riskTolerance = risk;
    }
    if (aiTooling === "false") input.aiToolingAvailable = false;
    return input;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const input = buildInput();
    if (Object.keys(input).length === 0) {
      setError("Change at least one input before recomputing.");
      return;
    }
    startTransition(async () => {
      const result = await editInputsRecomputeAction(analysisId, input);
      if (result && !result.ok) setError(result.message);
    });
  }

  return (
    <div id="edit-inputs" className="scroll-mt-4">
      <Panel title="Edit inputs">
        <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          These fields show the values this analysis actually used. Change any
          of them and recompute — the result is a new linked version.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm">
          <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-2 xl:grid-cols-3">
            <FormField
              label="Budget (USD)"
              htmlFor="edit-budget"
              className="mb-0"
            >
              <Input
                id="edit-budget"
                type="number"
                min={0}
                step="1"
                placeholder={initialBudget === "" ? "No budget target — add one" : undefined}
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
              <SourceLine>
                {initialBudget === "" ? "no budget target was submitted" : "your submission"}
              </SourceLine>
            </FormField>

            <FormField
              label="Deadline (weeks)"
              htmlFor="edit-deadline"
              className="mb-0"
            >
              <Input
                id="edit-deadline"
                type="number"
                min={0}
                step="0.1"
                placeholder={initialDeadline === "" ? "No deadline target — add one" : undefined}
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
              <SourceLine>
                {initialDeadline === "" ? "no deadline target was submitted" : "your submission"}
              </SourceLine>
            </FormField>

            <FormField
              label="Scope to deliver"
              htmlFor="edit-scope"
              hint="Lower scope defers the lowest-priority items; the plan names exactly which."
              className="mb-0"
            >
              <Select id="edit-scope" value={scope} onChange={(event) => setScope(event.target.value)}>
                <option value="">Full scope (current)</option>
                <option value="0.9">90% of scope</option>
                <option value="0.8">80% of scope</option>
                <option value="0.7">70% of scope</option>
              </Select>
            </FormField>

            <FormField
              label="Review capacity (hours/week)"
              htmlFor="edit-review-capacity"
              className="mb-0"
            >
              <Input
                id="edit-review-capacity"
                type="number"
                min={0}
                step="0.1"
                placeholder={initialReviewCapacity === "" ? "Not configured — add hours/week" : undefined}
                value={reviewCapacity}
                onChange={(event) => setReviewCapacity(event.target.value)}
              />
              <SourceLine>
                {capacityDeclared
                  ? "company profile (declared review hours × availability)"
                  : "not configured — plans currently skip the reviewer-capacity check"}
              </SourceLine>
            </FormField>

            <FormField
              label="Labor rates"
              htmlFor="edit-rates"
              hint="If your real rates differ from the team-profile rates."
              className="mb-0"
            >
              <Select id="edit-rates" value={rates} onChange={(event) => setRates(event.target.value)}>
                <option value="">Keep current rates (from team profiles)</option>
                <option value="0.8">−20%</option>
                <option value="0.9">−10%</option>
                <option value="1.1">+10%</option>
                <option value="1.25">+25%</option>
              </Select>
            </FormField>

            <FormField
              label="Risk tolerance"
              htmlFor="edit-risk"
              hint="How strongly lower-risk plans are preferred in the ranking."
              className="mb-0"
            >
              <Select id="edit-risk" value={risk} onChange={(event) => setRisk(event.target.value)}>
                {(["low", "medium", "high"] as const).map((level) => (
                  <option key={level} value={level}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                    {level === initialRisk ? " (current)" : ""}
                  </option>
                ))}
              </Select>
              <SourceLine>
                {constraints?.riskTolerance !== undefined
                  ? "your submission (or workspace default)"
                  : "workspace default"}
              </SourceLine>
            </FormField>

            <FormField
              label="AI tooling"
              htmlFor="edit-ai-tooling"
              hint="“Not available” removes AI-agent plans from consideration."
              className="mb-0"
            >
              <Select
                id="edit-ai-tooling"
                value={aiTooling}
                onChange={(event) => setAiTooling(event.target.value)}
              >
                <option value="">Available (current)</option>
                <option value="false">Not available</option>
              </Select>
            </FormField>
          </div>

          {error ? (
            <p role="alert" className="font-plan-sans text-body-sm text-rose">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-stack-sm">
            <Button type="submit" variant="primary" pending={isPending}>
              Recompute with these changes
            </Button>
            <p aria-live="polite" className="font-plan-sans text-body-sm text-on-surface-variant">
              {isPending
                ? "Recomputing — creating a new analysis version…"
                : "Recomputes deterministically (no AI re-read) — typically well under a minute here. Creates a new version linked to this one; nothing is lost."}
            </p>
          </div>
        </form>
      </Panel>
    </div>
  );
}
