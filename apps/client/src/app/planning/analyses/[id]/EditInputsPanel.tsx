"use client";

import { useState, useTransition } from "react";

import { Button, FormField, Input, Panel, Select } from "@/components/planning/ui";

import { editInputsRecomputeAction } from "./questions-actions";

/**
 * Plain-language edit surface (rescue: replaces the raw multiplier grid as
 * the PRIMARY way to correct budget, deadline, scope, review capacity, and
 * rates after an analysis). Every field explains what it does; blank means
 * unchanged; submitting recomputes deterministically into a new version.
 * The expert multiplier form (RecomputeForm) remains available elsewhere
 * on the page for advanced what-ifs.
 */

interface Props {
  analysisId: string;
  constraints: {
    budgetUsd: number | null;
    deadlineWeeks: number | null;
    riskTolerance?: "low" | "medium" | "high";
  } | null;
  reviewCapacityDeclared: boolean;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function EditInputsPanel({ analysisId, constraints, reviewCapacityDeclared }: Props) {
  const [budget, setBudget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [scope, setScope] = useState("");
  const [reviewCapacity, setReviewCapacity] = useState("");
  const [rates, setRates] = useState("");
  const [risk, setRisk] = useState("");
  const [aiTooling, setAiTooling] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function buildInput() {
    const input: Parameters<typeof editInputsRecomputeAction>[1] = {};
    if (budget.trim() !== "" && Number.isFinite(Number(budget))) {
      input.budgetUsd = Number(budget);
    }
    if (deadline.trim() !== "" && Number.isFinite(Number(deadline))) {
      input.deadlineWeeks = Number(deadline);
    }
    if (scope !== "") input.scopePct = Number(scope);
    if (reviewCapacity.trim() !== "" && Number.isFinite(Number(reviewCapacity))) {
      input.reviewCapacityHoursPerWeek = Number(reviewCapacity);
    }
    if (rates !== "") input.laborRateMultiplier = Number(rates);
    if (risk === "low" || risk === "medium" || risk === "high") input.riskTolerance = risk;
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
          Correct or explore the inputs behind this analysis. Leave a field
          blank to keep its current value.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm">
          <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-2 xl:grid-cols-3">
            <FormField
              label="Budget (USD)"
              htmlFor="edit-budget"
              hint={
                constraints?.budgetUsd != null
                  ? `Current: ${usd.format(constraints.budgetUsd)}. Empty keeps it.`
                  : "No budget target set. Empty keeps it that way."
              }
              className="mb-0"
            >
              <Input
                id="edit-budget"
                type="number"
                min={0}
                step="1"
                placeholder="Unchanged"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </FormField>

            <FormField
              label="Deadline (weeks)"
              htmlFor="edit-deadline"
              hint={
                constraints?.deadlineWeeks != null
                  ? `Current: ${constraints.deadlineWeeks} weeks. Empty keeps it.`
                  : "No deadline target set. Empty keeps it that way."
              }
              className="mb-0"
            >
              <Input
                id="edit-deadline"
                type="number"
                min={0}
                step="0.1"
                placeholder="Unchanged"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
            </FormField>

            <FormField
              label="Scope to deliver"
              htmlFor="edit-scope"
              hint="Lower scope defers the lowest-priority items; the plan names exactly which."
              className="mb-0"
            >
              <Select id="edit-scope" value={scope} onChange={(event) => setScope(event.target.value)}>
                <option value="">Keep full scope</option>
                <option value="0.9">90% of scope</option>
                <option value="0.8">80% of scope</option>
                <option value="0.7">70% of scope</option>
              </Select>
            </FormField>

            <FormField
              label="Review capacity (hours/week)"
              htmlFor="edit-review-capacity"
              hint={
                reviewCapacityDeclared
                  ? "Hours per week your team can spend reviewing finished work."
                  : "Not configured yet — declaring it enables the reviewer-capacity check."
              }
              className="mb-0"
            >
              <Input
                id="edit-review-capacity"
                type="number"
                min={0}
                step="1"
                placeholder="Unchanged"
                value={reviewCapacity}
                onChange={(event) => setReviewCapacity(event.target.value)}
              />
            </FormField>

            <FormField
              label="Labor rates"
              htmlFor="edit-rates"
              hint="If your real rates differ from the profile rates."
              className="mb-0"
            >
              <Select id="edit-rates" value={rates} onChange={(event) => setRates(event.target.value)}>
                <option value="">Keep current rates</option>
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
                <option value="">Unchanged</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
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
                <option value="">Available</option>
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
                : "Takes seconds. Creates a new version linked to this one — nothing is lost."}
            </p>
          </div>
        </form>
      </Panel>
    </div>
  );
}
