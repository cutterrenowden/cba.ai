import { can } from "@cba/api";

import {
  Banner,
  ErrorBanner,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

import { NewAnalysisForm } from "./NewAnalysisForm";
import { composerValuesFromRawInput, type ComposerFormValues } from "./payload";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "New analysis" };

const WIZARD_STEPS = [
  { n: 1, label: "Describe the work", state: "current" as const },
  { n: 2, label: "Generate scenarios", state: "next" as const },
  { n: 3, label: "Review & export", state: "next" as const },
];

function WizardSteps() {
  return (
    <ol className="flex flex-wrap items-center gap-x-6 gap-y-2">
      {WIZARD_STEPS.map((step) => (
        <li key={step.n} className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full font-plan-sans text-xs ${
              step.state === "current"
                ? "bg-gold font-bold text-black"
                : "border border-outline-variant text-on-surface-variant"
            }`}
          >
            {step.n}
          </span>
          <span
            className={`font-plan-sans text-body-sm ${
              step.state === "current" ? "text-on-surface" : "text-on-surface-variant"
            }`}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default async function NewAnalysisPage({
  searchParams,
}: {
  searchParams?: Promise<{ goal?: string; from?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  // "Back to backlog" / "Edit inputs" carry the source analysis id; the
  // composer restores the FULL stored submission from it. The bare goal
  // param remains as the legacy fallback.
  const initialGoal = params?.goal;
  let initialValues: ComposerFormValues | null = null;
  let restoredFromGoal: string | null = null;
  if (params?.from) {
    const source = await dataSource.getAnalysis(params.from);
    if (source.ok && source.data.rawInput !== undefined) {
      restoredFromGoal = source.data.goal;
      initialValues = composerValuesFromRawInput(source.data.rawInput);
      // Recomputed versions carry negotiated budget/deadline in their
      // EFFECTIVE constraints; restoring the abandoned originals silently
      // reproduced the crisis the user just recomputed away (panel P2).
      const effective = source.data.constraints ?? null;
      if (initialValues && effective) {
        if (effective.budgetUsd !== null && effective.budgetUsd !== undefined) {
          initialValues.budgetUsd = String(effective.budgetUsd);
        }
        if (effective.deadlineWeeks !== null && effective.deadlineWeeks !== undefined) {
          initialValues.deadlineWeeks = String(effective.deadlineWeeks);
        }
        if (effective.riskTolerance) {
          initialValues.riskTolerance = effective.riskTolerance;
        }
      }
    }
  }

  if (!can(user, "runAnalysis")) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader eyebrow="New analysis" title="New analysis" />
        <div className="py-stack-lg">
          <PermissionDenied />
        </div>
      </div>
    );
  }

  const workItemsResult = await dataSource.getWorkItems();

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="New analysis"
        title="Plan this work with the team you have"
        description="Describe the work. Paste a backlog, enter items, or pull from Jira. ARCHITECT returns ranked staffing plans with cost, timeline, and the tradeoffs behind them."
      />

      <div className="mt-stack-sm">
        <WizardSteps />
      </div>

      <div className="py-stack-lg">
        {initialValues ? (
          <div className="mb-stack-md">
            <Banner>
              Restored from {restoredFromGoal ? `“${restoredFromGoal}”` : "your earlier analysis"} — edit
              anything and resubmit.
            </Banner>
          </div>
        ) : null}
        {!workItemsResult.ok ? <ErrorBanner error={workItemsResult.error} /> : null}
        <NewAnalysisForm
          workItems={workItemsResult.ok ? workItemsResult.data.items : []}
          initialGoal={initialGoal}
          initialValues={initialValues ?? undefined}
        />
      </div>
    </div>
  );
}
