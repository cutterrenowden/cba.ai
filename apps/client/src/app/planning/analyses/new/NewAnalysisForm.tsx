"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ExternalWorkItemResponse } from "@cba/contracts";

import {
  Banner,
  Button,
  ErrorBanner,
  fieldErrorId,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/planning/ui";

import { createAnalysisAction, type CreateAnalysisActionState } from "./actions";
import {
  EMPTY_STRUCTURED_ITEM,
  emptyComposerFormValues,
  validateComposerFormValues,
  type ComposerFormValues,
  type FieldErrors,
  type InputMode,
} from "./payload";
import { WorkItemPicker } from "./WorkItemPicker";

// Idle form state lives here, not in `./actions`: a module-level `"use server"`
// file may only export async functions. Types are erased and remain importable.
const IDLE_STATE: CreateAnalysisActionState = { status: "idle" };

/** sessionStorage breadcrumb for a submission in its pre-progress window. */
const PENDING_SUBMISSION_KEY = "cba-pending-analysis";

const INPUT_MODE_TABS: { value: InputMode; label: string; hint: string }[] = [
  {
    value: "backlog",
    label: "Paste backlog",
    hint: "Fastest start. Paste tickets or notes from anywhere.",
  },
  {
    value: "structured",
    label: "Structured items",
    hint: "Enter work items with hours and labels directly.",
  },
  {
    value: "jira",
    label: "From Jira",
    hint: "Optional: use synced Jira work when the backlog is already connected.",
  },
];

/**
 * Field ids in visual order, used to move focus to the first invalid field
 * after a failed submit (GOV.UK error pattern; audit BL-33). `workItems`
 * errors point at the first structured-item title input.
 */
const FIELD_FOCUS_ORDER: Array<{ key: string; id: string }> = [
  { key: "goal", id: "goal" },
  { key: "backlogText", id: "backlogText" },
  { key: "workItems", id: "item-title-0" },
  { key: "constraints.budgetUsd", id: "budgetUsd" },
  { key: "constraints.deadlineWeeks", id: "deadlineWeeks" },
  { key: "constraints.riskTolerance", id: "riskTolerance" },
];

function focusFirstInvalidField(errors: FieldErrors) {
  const first = FIELD_FOCUS_ORDER.find((field) => errors[field.key]);
  if (!first) return;
  document.getElementById(first.id)?.focus();
}

/**
 * Genuine AI-service failures get honest next steps (audit BL-12): the
 * refusal to fabricate stays, and the banner names the two working
 * alternatives. Form input is preserved by React state, so nothing typed
 * is lost.
 */
const AI_FAILURE_COPY: Record<string, { title?: string; description: string }> = {
  LLM_INVALID_OUTPUT: {
    title: "The AI service could not process the backlog",
    description:
      "The AI service could not turn the pasted backlog into work items, and nothing was fabricated in its place. Try Structured items or “Fill with a sample project” — both compute without the AI service.",
  },
  LLM_UNAVAILABLE: {
    description:
      "The AI service is temporarily unreachable, so the pasted backlog was not processed. Retry, or try Structured items or “Fill with a sample project” — both compute without the AI service.",
  },
  TIMEOUT: {
    description:
      "The AI service took too long to answer, so the pasted backlog was not processed. Retry, or try Structured items or “Fill with a sample project” — both compute without the AI service.",
  },
};

/**
 * One-click realistic sample (a client-portal rebuild) so a first-time user
 * or a live demo never starts from a blank form. Fills the deterministic
 * structured-items mode: no Jira, no LLM, no setup.
 */
const SAMPLE_PROJECT: {
  goal: string;
  budgetUsd: string;
  deadlineWeeks: string;
  items: { title: string; estimatedHours: string; labels: string; dependsOn: string }[];
} = {
  goal: "Deliver the client portal rebuild in 12 weeks",
  budgetUsd: "250000",
  deadlineWeeks: "12",
  items: [
    { title: "Auth and session management on the new identity service", estimatedHours: "64", labels: "backend, security", dependsOn: "" },
    { title: "Tenant onboarding, roles, and permissions", estimatedHours: "48", labels: "backend", dependsOn: "" },
    { title: "Dashboard widget grid with saved layouts", estimatedHours: "72", labels: "frontend", dependsOn: "" },
    { title: "Usage-report exports (CSV/PDF)", estimatedHours: "28", labels: "backend, reports", dependsOn: "" },
    { title: "Billing integration with the legacy SOAP service", estimatedHours: "60", labels: "backend", dependsOn: "" },
    { title: "Notification center (email and in-app)", estimatedHours: "36", labels: "frontend, backend", dependsOn: "" },
    { title: "Test-suite hardening and end-to-end coverage", estimatedHours: "40", labels: "testing", dependsOn: "" },
    { title: "Docs and onboarding guides", estimatedHours: "20", labels: "docs", dependsOn: "" },
  ],
};

function StepLabel({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="mb-stack-sm font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
      <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-outline-variant text-xs text-on-surface">
        {n}
      </span>
      {children}
    </p>
  );
}

export function NewAnalysisForm({
  workItems,
  initialGoal,
  initialValues,
}: {
  workItems: ExternalWorkItemResponse[];
  /** Pre-fills the goal when returning from an analysis (e.g. "Back to backlog"). */
  initialGoal?: string;
  /** Full composer restoration (from a stored analysis's rawInput). */
  initialValues?: ComposerFormValues;
}) {
  const [state, formAction, isPending] = useActionState(createAnalysisAction, IDLE_STATE);
  const [values, setValues] = useState<ComposerFormValues>(() =>
    initialValues ?? {
      ...emptyComposerFormValues(),
      goal: initialGoal ?? "",
    },
  );
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const fieldErrors = { ...clientErrors, ...state.fieldErrors };

  // Server-side validation results move focus to the first invalid field
  // (audit BL-33), matching the client-side path in handleSubmit.
  useEffect(() => {
    if (state.fieldErrors && Object.keys(state.fieldErrors).length > 0) {
      focusFirstInvalidField(state.fieldErrors);
    }
  }, [state]);

  /** aria-invalid / aria-describedby pair for an errored field (BL-33). */
  function errorProps(key: string, id: string) {
    return fieldErrors[key]
      ? { "aria-invalid": true as const, "aria-describedby": fieldErrorId(id) }
      : {};
  }

  function update<K extends keyof ComposerFormValues>(key: K, value: ComposerFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateStructuredItem(index: number, patch: Partial<ComposerFormValues["structuredItems"][number]>) {
    setValues((prev) => ({
      ...prev,
      structuredItems: prev.structuredItems.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function addStructuredItem() {
    setValues((prev) => ({
      ...prev,
      structuredItems: [...prev.structuredItems, { ...EMPTY_STRUCTURED_ITEM }],
    }));
  }

  function removeStructuredItem(index: number) {
    setValues((prev) => ({
      ...prev,
      structuredItems: prev.structuredItems.filter((_, i) => i !== index),
    }));
  }

  function fillSampleProject() {
    setClientErrors({});
    setValues((prev) => ({
      ...prev,
      goal: prev.goal.trim() === "" ? SAMPLE_PROJECT.goal : prev.goal,
      inputMode: "structured",
      structuredItems: SAMPLE_PROJECT.items.map((item) => ({ ...item })),
      budgetUsd: SAMPLE_PROJECT.budgetUsd,
      deadlineWeeks: SAMPLE_PROJECT.deadlineWeeks,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const errors = validateComposerFormValues(values);
    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      setClientErrors(errors);
      focusFirstInvalidField(errors);
    } else {
      setClientErrors({});
      // A refresh during the brief inline start phase (before the progress
      // page mounts) stranded users on an empty form while the run kept
      // going server-side (pass-2 skeptic P2) — leave a breadcrumb.
      try {
        sessionStorage.setItem(
          PENDING_SUBMISSION_KEY,
          JSON.stringify({ goal: values.goal, at: Date.now() }),
        );
      } catch {
        // Storage unavailable (private mode): the breadcrumb is best-effort.
      }
    }
  }

  // Pending-submission breadcrumb (see handleSubmit): shown only on a
  // fresh form so a normal return visit is not nagged.
  const [pendingNote, setPendingNote] = useState<string | null>(null);
  useEffect(() => {
    if (initialValues || initialGoal) return;
    try {
      const raw = sessionStorage.getItem(PENDING_SUBMISSION_KEY);
      if (!raw) return;
      const marker = JSON.parse(raw) as { goal?: string; at?: number };
      if (marker.at && Date.now() - marker.at < 5 * 60 * 1000) {
        setPendingNote(marker.goal ?? "");
      } else {
        sessionStorage.removeItem(PENDING_SUBMISSION_KEY);
      }
    } catch {
      // Unreadable marker: ignore.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function dismissPendingNote() {
    try {
      sessionStorage.removeItem(PENDING_SUBMISSION_KEY);
    } catch {
      // best-effort
    }
    setPendingNote(null);
  }

  const activeTab = INPUT_MODE_TABS.find((tab) => tab.value === values.inputMode);
  const aiFailureCopy = state.formError ? AI_FAILURE_COPY[state.formError.code] : undefined;

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-stack-lg">
      {pendingNote !== null ? (
        <Banner>
          A submission from a moment ago may still be running — check the{" "}
          <a href="/planning/analyses" className="text-gold underline underline-offset-4">
            Analyses list
          </a>
          .{" "}
          <button
            type="button"
            onClick={dismissPendingNote}
            className="font-plan-sans text-body-sm text-on-surface-variant underline underline-offset-4"
          >
            Dismiss
          </button>
        </Banner>
      ) : null}
      <input type="hidden" name="values" value={JSON.stringify(values)} readOnly />

      {state.formError ? (
        <ErrorBanner
          error={state.formError}
          title={aiFailureCopy?.title}
          description={aiFailureCopy?.description}
          onRetry={
            aiFailureCopy && state.formError.retryable
              ? () => formRef.current?.requestSubmit()
              : undefined
          }
        />
      ) : null}

      <div>
        <StepLabel n={1}>Name the goal</StepLabel>
        <FormField
          label="Goal"
          htmlFor="goal"
          hint="One sentence: what does success look like?"
          error={fieldErrors.goal}
        >
          <Input
            id="goal"
            name="goal"
            value={values.goal}
            onChange={(event) => update("goal", event.target.value)}
            placeholder="e.g. Ship portal v2 before the fall conference"
            {...errorProps("goal", "goal")}
          />
        </FormField>
      </div>

      <div>
        <StepLabel n={2}>Add the work</StepLabel>
        <div className="mb-stack-sm flex flex-wrap items-center gap-2">
          {INPUT_MODE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => update("inputMode", tab.value)}
              aria-pressed={values.inputMode === tab.value}
              className={`rounded-plan px-4 py-2 font-plan-sans text-label-caps uppercase tracking-widest transition-colors ${
                values.inputMode === tab.value
                  ? "bg-gold font-bold text-black"
                  : "border border-outline-variant text-on-surface hover:border-gold hover:text-gold"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={fillSampleProject}
            className="ml-auto inline-flex min-h-6 items-center rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Fill with a sample project
          </button>
        </div>
        {activeTab ? (
          <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            {activeTab.hint}
          </p>
        ) : null}

        {values.inputMode === "backlog" ? (
          <FormField
            label="Backlog text"
            htmlFor="backlogText"
            hint="Paste raw ticket titles, notes, or a rough backlog. ARCHITECT structures the work for comparison."
            error={fieldErrors.backlogText}
          >
            <Textarea
              id="backlogText"
              rows={8}
              value={values.backlogText}
              onChange={(event) => update("backlogText", event.target.value)}
              placeholder="Paste ticket titles, notes, or a rough backlog description..."
              {...errorProps("backlogText", "backlogText")}
            />
          </FormField>
        ) : null}

        {values.inputMode === "structured" ? (
          <div>
            <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Estimated hours are optional; a wider optimistic/pessimistic range
              is derived automatically.
            </p>
            <div className="flex flex-col gap-stack-sm">
              {values.structuredItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-2 rounded-plan-lg border border-outline-variant p-stack-sm md:grid-cols-[2fr_1fr_1fr_1fr_auto]"
                >
                  <FormField label="Title" htmlFor={`item-title-${index}`} className="mb-0">
                    <Input
                      id={`item-title-${index}`}
                      value={item.title}
                      onChange={(event) => updateStructuredItem(index, { title: event.target.value })}
                      placeholder="Work item title"
                      {...(index === 0 ? errorProps("workItems", "item-title-0") : {})}
                    />
                  </FormField>
                  <FormField label="Est. hours" htmlFor={`item-hours-${index}`} className="mb-0">
                    <Input
                      id={`item-hours-${index}`}
                      type="number"
                      min={0}
                      value={item.estimatedHours}
                      onChange={(event) => updateStructuredItem(index, { estimatedHours: event.target.value })}
                      placeholder="e.g. 40"
                    />
                  </FormField>
                  <FormField label="Labels" htmlFor={`item-labels-${index}`} className="mb-0">
                    <Input
                      id={`item-labels-${index}`}
                      value={item.labels}
                      onChange={(event) => updateStructuredItem(index, { labels: event.target.value })}
                      placeholder="backend, security"
                    />
                  </FormField>
                  <FormField label="Depends on" htmlFor={`item-depends-${index}`} className="mb-0">
                    <Input
                      id={`item-depends-${index}`}
                      value={item.dependsOn}
                      onChange={(event) => updateStructuredItem(index, { dependsOn: event.target.value })}
                      placeholder="Other item titles"
                    />
                  </FormField>
                  <div className="flex items-end">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => removeStructuredItem(index)}
                      disabled={values.structuredItems.length <= 1}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="secondary" type="button" onClick={addStructuredItem} className="mt-stack-sm">
              Add work item
            </Button>
            {fieldErrors.workItems ? (
              <p
                id={fieldErrorId("item-title-0")}
                className="mt-1 font-plan-sans text-body-sm text-rose"
              >
                {fieldErrors.workItems}
              </p>
            ) : null}
          </div>
        ) : null}

        {values.inputMode === "jira" ? (
          <FormField label="Synced Jira work items" error={fieldErrors.workItemSource}>
            <WorkItemPicker
              items={workItems}
              selectedKeys={values.jiraExternalKeys}
              onChange={(keys) => update("jiraExternalKeys", keys)}
            />
          </FormField>
        ) : null}
      </div>

      <div>
        <StepLabel n={3}>Set constraints (optional)</StepLabel>
        <div className="grid grid-cols-1 gap-stack-sm md:grid-cols-3">
          <FormField
            label="Budget (USD, optional)"
            htmlFor="budgetUsd"
            error={fieldErrors["constraints.budgetUsd"]}
          >
            <Input
              id="budgetUsd"
              type="number"
              min={0}
              value={values.budgetUsd}
              onChange={(event) => update("budgetUsd", event.target.value)}
              placeholder="e.g. 25000"
              {...errorProps("constraints.budgetUsd", "budgetUsd")}
            />
          </FormField>
          <FormField
            label="Deadline (weeks, optional)"
            htmlFor="deadlineWeeks"
            error={fieldErrors["constraints.deadlineWeeks"]}
          >
            <Input
              id="deadlineWeeks"
              type="number"
              min={0}
              step="0.1"
              value={values.deadlineWeeks}
              onChange={(event) => update("deadlineWeeks", event.target.value)}
              placeholder="e.g. 6"
              {...errorProps("constraints.deadlineWeeks", "deadlineWeeks")}
            />
          </FormField>
          <FormField
            label="Risk tolerance (optional)"
            htmlFor="riskTolerance"
            error={fieldErrors["constraints.riskTolerance"]}
          >
            <Select
              id="riskTolerance"
              value={values.riskTolerance}
              onChange={(event) => update("riskTolerance", event.target.value as ComposerFormValues["riskTolerance"])}
            >
              <option value="">Unspecified</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </FormField>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-stack-sm">
        <Button type="submit" variant="primary" pending={isPending}>
          Generate scenarios
        </Button>
        {/* Polite live region announcing the in-flight state (audit BL-13);
            the visible text doubles as the sighted progress indicator.
            Honest latency (rescue RC3): structured items compute in
            seconds; AI-read paths take minutes and hand off to the live
            progress page immediately after submit. */}
        <p aria-live="polite" className="font-plan-sans text-body-sm text-on-surface-variant">
          {isPending
            ? "Starting the analysis…"
            : values.inputMode === "structured"
              ? "Structured items compute without AI — usually well under a minute."
              : "ARCHITECT reads each work item with AI — typically a few minutes. You'll see live progress on the next page."}
        </p>
      </div>
    </form>
  );
}
