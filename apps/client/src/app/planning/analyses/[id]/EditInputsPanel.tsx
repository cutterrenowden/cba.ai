"use client";

import { useState, useTransition } from "react";

import type { AnalysisInputsUsed } from "@cba/contracts";

import { Button, FormField, Input, Panel, Select } from "@/components/planning/ui";

import { editInputsRecomputeAction } from "./questions-actions";
import {
  inputSourceText,
  type EditableInputKey,
  type InputSource,
} from "./input-sources";

/**
 * Plain-language edit surface: the PRIMARY way to correct budget, deadline,
 * scope, review capacity, AI availability, and rates after an analysis.
 *
 * Every control is preselected to the value THIS analysis version actually
 * used (`AnalysisResponse.inputsUsed`) and names where that value came
 * from. Two fields used to have no read-side value at all, so the panel
 * labelled its own first option "(current)": a page headed "RECOMMENDED
 * PLAN — REDUCED SCOPE — 70% SCOPE" showed "Full scope (current)"
 * preselected, and a plan whose "AI's role: none — implementation in this
 * plan is all-human" showed "Available (current)". Choosing the genuinely
 * different option then read as no change at all — "Change at least one
 * input before recomputing." (evaluator P1, reproduced on the rendered
 * app.) The word "current" is gone: each field says what ran and where it
 * came from, and workspace defaults appear as separate context.
 *
 * The expert multiplier form (RecomputeForm) remains under Advanced
 * what-ifs.
 */

interface Props {
  analysisId: string;
  /** The values this version ran on; null on legacy rows (no prefill). */
  inputsUsed: AnalysisInputsUsed | null;
  /** Where each of those values came from (version-note.ts). */
  sources: Record<EditableInputKey, InputSource> | null;
  /**
   * Workspace-level context shown ALONGSIDE the value in force — never as
   * the value in force. The capacity board quoting the workspace ceiling on
   * an analysis that ran at a declared figure is the same class of bug.
   */
  workspaceDefaults?: {
    reviewCapacityHoursPerWeek: number | null;
  } | null;
  /** Compounded labor-rate multiplier in force, 1 when none was declared. */
  laborRateMultiplierInForce?: number;
}

/** Small muted provenance line under a field. */
function SourceLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">{children}</p>
  );
}

/** The four scope rungs the panel offers, plus whatever this version ran at. */
const SCOPE_RUNGS = [1, 0.9, 0.8, 0.7];

function scopeOptionLabel(value: number): string {
  return value >= 1
    ? "Full scope — deliver the whole backlog"
    : `At least ${Math.round(value * 100)}% — defer the rest`;
}

const num = (value: number | null | undefined) => (value != null ? String(value) : "");

export function EditInputsPanel({
  analysisId,
  inputsUsed,
  sources,
  workspaceDefaults,
  laborRateMultiplierInForce = 1,
}: Props) {
  // The values this analysis actually used — the diff baseline AND the
  // initial selection. They must be the same thing, or "changed" lies.
  const usedBudget = num(inputsUsed?.budgetUsd);
  const usedDeadline = num(inputsUsed?.deadlineWeeks);
  const usedReviewCapacity = num(inputsUsed?.reviewCapacityHoursPerWeek);
  const usedRisk = inputsUsed?.riskTolerance ?? "medium";
  const usedScope = inputsUsed?.scopePct ?? 1;
  const usedAi = inputsUsed?.aiToolingAvailable ?? true;

  const [budget, setBudget] = useState(usedBudget);
  const [deadline, setDeadline] = useState(usedDeadline);
  const [scope, setScope] = useState(String(usedScope));
  const [reviewCapacity, setReviewCapacity] = useState(usedReviewCapacity);
  const [rates, setRates] = useState("");
  const [risk, setRisk] = useState<string>(usedRisk);
  const [aiTooling, setAiTooling] = useState(usedAi ? "true" : "false");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const sourceText = (key: EditableInputKey) =>
    sources ? inputSourceText(sources[key]) : "Used by this analysis";

  const scopeOptions = SCOPE_RUNGS.includes(usedScope)
    ? SCOPE_RUNGS
    : [...SCOPE_RUNGS, usedScope].sort((a, b) => b - a);

  /**
   * Only fields the customer actually CHANGED become overrides. The
   * baseline is the value this version used, so resubmitting an untouched
   * field is a no-op and picking a different value is always a real change.
   * (The server prunes no-op overrides too, so a version can never claim a
   * change it did not make.)
   */
  function buildInput() {
    const input: Parameters<typeof editInputsRecomputeAction>[1] = {};
    const numberChanged = (value: string, initial: string) => {
      if (value.trim() === "" || !Number.isFinite(Number(value))) return false;
      return initial === "" || Number(value) !== Number(initial);
    };
    if (numberChanged(budget, usedBudget)) input.budgetUsd = Number(budget);
    if (numberChanged(deadline, usedDeadline)) input.deadlineWeeks = Number(deadline);
    if (Number(scope) !== usedScope) input.scopePct = Number(scope);
    if (numberChanged(reviewCapacity, usedReviewCapacity)) {
      input.reviewCapacityHoursPerWeek = Number(reviewCapacity);
    }
    if (rates !== "") input.laborRateMultiplier = Number(rates);
    if ((risk === "low" || risk === "medium" || risk === "high") && risk !== usedRisk) {
      input.riskTolerance = risk;
    }
    if ((aiTooling === "true") !== usedAi) input.aiToolingAvailable = aiTooling === "true";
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
      // A refused application must say so here — the version banner is on
      // the NEXT page and never renders when the recompute did not happen.
      if (result && !result.ok) setError(result.message);
    });
  }

  const workspaceReview = workspaceDefaults?.reviewCapacityHoursPerWeek ?? null;
  const workspaceReviewDiffers =
    workspaceReview !== null &&
    inputsUsed?.reviewCapacityHoursPerWeek != null &&
    Math.abs(workspaceReview - inputsUsed.reviewCapacityHoursPerWeek) > 0.05;

  return (
    <div id="edit-inputs" className="scroll-mt-4">
      <Panel title="Edit inputs">
        <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
          Every field below is set to the value this analysis version actually
          used, and says where that value came from. Change any of them and
          recompute — the result is a new linked version.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-stack-sm">
          <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-2 xl:grid-cols-3">
            <FormField label="Budget (USD)" htmlFor="edit-budget" className="mb-0">
              <Input
                id="edit-budget"
                type="number"
                min={0}
                step="1"
                placeholder={usedBudget === "" ? "No budget target — add one" : undefined}
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
              <SourceLine>
                {usedBudget === ""
                  ? "No budget target — none was submitted, and none is enforced"
                  : sourceText("budgetUsd")}
              </SourceLine>
            </FormField>

            <FormField label="Deadline (weeks)" htmlFor="edit-deadline" className="mb-0">
              <Input
                id="edit-deadline"
                type="number"
                min={0}
                step="0.1"
                placeholder={usedDeadline === "" ? "No deadline target — add one" : undefined}
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
              <SourceLine>
                {usedDeadline === ""
                  ? "No deadline target — none was submitted, and none is enforced"
                  : sourceText("deadlineWeeks")}
              </SourceLine>
            </FormField>

            {/* A target, and the options say so. Scope is met by DEFERRING
                WHOLE ITEMS — lowest priority first, and never an item whose
                dependents are staying in — so the plan usually delivers
                more than the target asks for, and the result panel states
                the share it actually delivers. It never thins an item's
                effort: "70%" is not "every item for 70% of the work". */}
            <FormField
              label="Scope to deliver"
              htmlFor="edit-scope"
              hint="A target: the plan defers whole low-priority items until the remaining work fits, names exactly which, and reports the share it actually delivers. Items are never part-built."
              className="mb-0"
            >
              <Select
                id="edit-scope"
                value={scope}
                onChange={(event) => setScope(event.target.value)}
              >
                {scopeOptions.map((value) => (
                  <option key={value} value={String(value)}>
                    {scopeOptionLabel(value)}
                  </option>
                ))}
              </Select>
              <SourceLine>
                {inputsUsed?.scopeDeclared
                  ? sourceText("scopePct")
                  : "Used by this analysis — the full backlog (no scope target was set)"}
              </SourceLine>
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
                placeholder={
                  usedReviewCapacity === "" ? "Not configured — add hours/week" : undefined
                }
                value={reviewCapacity}
                onChange={(event) => setReviewCapacity(event.target.value)}
              />
              <SourceLine>
                {usedReviewCapacity === ""
                  ? "Not configured — plans currently skip the reviewer-capacity check"
                  : sourceText("reviewCapacityHoursPerWeek")}
                {workspaceReviewDiffers ? (
                  <span className="mt-0.5 block">
                    Workspace default: {Math.round(workspaceReview! * 10) / 10} h/week.
                  </span>
                ) : null}
              </SourceLine>
            </FormField>

            <FormField
              label="Labor rates"
              htmlFor="edit-rates"
              hint="A relative adjustment to the team-profile rates, if your real rates differ."
              className="mb-0"
            >
              <Select id="edit-rates" value={rates} onChange={(event) => setRates(event.target.value)}>
                <option value="">Keep the rates this analysis used</option>
                <option value="0.8">−20%</option>
                <option value="0.9">−10%</option>
                <option value="1.1">+10%</option>
                <option value="1.25">+25%</option>
              </Select>
              <SourceLine>
                {laborRateMultiplierInForce === 1
                  ? "Used by this analysis — team-profile rates from company settings"
                  : `Used by this analysis — team-profile rates ×${laborRateMultiplierInForce} (a further change compounds on top)`}
              </SourceLine>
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
                  </option>
                ))}
              </Select>
              <SourceLine>{sourceText("riskTolerance")}</SourceLine>
            </FormField>

            <FormField
              label="AI tooling"
              htmlFor="edit-ai-tooling"
              hint="“Not available” removes AI-agent plans from consideration; “Available” brings them back."
              className="mb-0"
            >
              <Select
                id="edit-ai-tooling"
                value={aiTooling}
                onChange={(event) => setAiTooling(event.target.value)}
              >
                <option value="true">Available</option>
                <option value="false">Not available</option>
              </Select>
              {/* One string, not adjacent nodes: the consequence has to
                  read as part of the same sentence as the source. */}
              <SourceLine>
                {usedAi
                  ? sourceText("aiToolingAvailable")
                  : `${sourceText("aiToolingAvailable")} — AI-assisted plans were excluded from this comparison`}
                {inputsUsed && !inputsUsed.aiToolingConfigured ? (
                  <span className="mt-0.5 block">
                    No AI agent resource profile is stored with this analysis;
                    turning AI tooling on re-reads it from your company profile
                    and fails with a message if none is configured.
                  </span>
                ) : null}
              </SourceLine>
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
