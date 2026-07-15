"use client";

import { useActionState, useState } from "react";
import type { ExternalWorkItemResponse } from "@cba/contracts";

import {
  Button,
  ErrorBanner,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/planning/ui";

import { createAnalysisAction, initialCreateAnalysisActionState } from "./actions";
import {
  EMPTY_STRUCTURED_ITEM,
  emptyComposerFormValues,
  validateComposerFormValues,
  type ComposerFormValues,
  type FieldErrors,
  type InputMode,
} from "./payload";
import { WorkItemPicker } from "./WorkItemPicker";

const INPUT_MODE_TABS: { value: InputMode; label: string }[] = [
  { value: "backlog", label: "Paste backlog text" },
  { value: "structured", label: "Structured work items" },
  { value: "jira", label: "Synced Jira work items" },
];

export function NewAnalysisForm({ workItems }: { workItems: ExternalWorkItemResponse[] }) {
  const [state, formAction, isPending] = useActionState(
    createAnalysisAction,
    initialCreateAnalysisActionState,
  );
  const [values, setValues] = useState<ComposerFormValues>(emptyComposerFormValues());
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});

  const fieldErrors = { ...clientErrors, ...state.fieldErrors };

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const errors = validateComposerFormValues(values);
    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      setClientErrors(errors);
    } else {
      setClientErrors({});
    }
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-stack-lg">
      <input type="hidden" name="values" value={JSON.stringify(values)} readOnly />

      {state.formError ? <ErrorBanner error={state.formError} /> : null}

      <FormField label="Goal" htmlFor="goal" error={fieldErrors.goal}>
        <Input
          id="goal"
          name="goal"
          value={values.goal}
          onChange={(event) => update("goal", event.target.value)}
          placeholder="e.g. Ship portal v2 before the fall conference"
        />
      </FormField>

      <div>
        <div className="mb-stack-sm flex flex-wrap gap-2">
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
        </div>

        {values.inputMode === "backlog" ? (
          <FormField
            label="Backlog text"
            htmlFor="backlogText"
            hint="Paste raw backlog notes; the LLM backlog normalizer will structure them."
            error={fieldErrors.backlogText}
          >
            <Textarea
              id="backlogText"
              rows={8}
              value={values.backlogText}
              onChange={(event) => update("backlogText", event.target.value)}
              placeholder="Paste ticket titles, notes, or a rough backlog description..."
            />
          </FormField>
        ) : null}

        {values.inputMode === "structured" ? (
          <div>
            <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Enter work items directly. Estimated hours are optional; a wider
              optimistic/pessimistic range is derived automatically.
            </p>
            <div className="flex flex-col gap-stack-sm">
              {values.structuredItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-2 rounded-plan-lg border border-outline-variant p-stack-sm md:grid-cols-[2fr_1fr_1fr_auto]"
                >
                  <FormField label="Title" htmlFor={`item-title-${index}`} className="mb-0">
                    <Input
                      id={`item-title-${index}`}
                      value={item.title}
                      onChange={(event) => updateStructuredItem(index, { title: event.target.value })}
                      placeholder="Work item title"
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
              <p className="mt-1 font-plan-sans text-body-sm text-rose">{fieldErrors.workItems}</p>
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

      <div>
        <Button type="submit" variant="primary" pending={isPending}>
          Run analysis
        </Button>
      </div>
    </form>
  );
}