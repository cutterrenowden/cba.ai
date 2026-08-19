/**
 * Shared shape/validation logic for the Plan Composer, used both by the
 * client form (immediate inline errors) and the "use server" action
 * (authoritative re-validation). `CreateAnalysisRequestSchema` is not a
 * discriminated union: `backlogText` / `workItems` / `workItemSource` are
 * three independent optional fields, and its `.refine` just requires
 * exactly one input mode to be populated. The composer's three tabs map
 * 1:1 onto those three fields - only the active tab's field is ever sent.
 *
 * This module intentionally does NOT import `CreateAnalysisRequestSchema`
 * (a value, not just a type) from `@cba/contracts`: that package's barrel
 * re-exports `./fixtures`, which uses `node:fs`/`node:path`/`node:url` at
 * module scope. Any "use client" component that transitively pulls in a
 * *value* import from `@cba/contracts` fails the Next.js client bundle
 * with an `UnhandledSchemeError` for those node: specifiers. This file is
 * imported directly by the client component (`NewAnalysisForm.tsx`), so it
 * sticks to plain hand-rolled checks (`validateComposerFormValues` below)
 * for instant client-side feedback. The real `CreateAnalysisRequestSchema.safeParse`
 * still runs authoritatively in `./validate.ts`, which is only ever
 * imported by the server action in `actions.ts`.
 */

export type InputMode = "backlog" | "structured" | "jira";

export type StructuredItemDraft = {
  title: string;
  estimatedHours: string;
  labels: string;
  /** Comma-separated titles (or keys) of items this one depends on. */
  dependsOn: string;
};

export type ComposerFormValues = {
  goal: string;
  inputMode: InputMode;
  backlogText: string;
  structuredItems: StructuredItemDraft[];
  jiraExternalKeys: string[];
  budgetUsd: string;
  deadlineWeeks: string;
  riskTolerance: "" | "low" | "medium" | "high";
};

export const EMPTY_STRUCTURED_ITEM: StructuredItemDraft = {
  title: "",
  estimatedHours: "",
  labels: "",
  dependsOn: "",
};

export function emptyComposerFormValues(): ComposerFormValues {
  return {
    goal: "",
    inputMode: "backlog",
    backlogText: "",
    structuredItems: [{ ...EMPTY_STRUCTURED_ITEM }],
    jiraExternalKeys: [],
    budgetUsd: "",
    deadlineWeeks: "",
    riskTolerance: "",
  };
}

/**
 * Builds a "loose" candidate request object (still needs
 * `CreateAnalysisRequestSchema.safeParse`) from the composer's form state.
 * Only the active tab's field is populated so submitting never accidentally
 * mixes input modes.
 */
export function buildCreateAnalysisCandidate(values: ComposerFormValues): unknown {
  const constraints: Record<string, unknown> = {};
  if (values.budgetUsd.trim() !== "") constraints.budgetUsd = Number(values.budgetUsd);
  if (values.deadlineWeeks.trim() !== "") constraints.deadlineWeeks = Number(values.deadlineWeeks);
  if (values.riskTolerance !== "") constraints.riskTolerance = values.riskTolerance;

  const candidate: Record<string, unknown> = {
    goal: values.goal,
    constraints,
  };

  if (values.inputMode === "backlog") {
    candidate.backlogText = values.backlogText;
  } else if (values.inputMode === "structured") {
    candidate.workItems = values.structuredItems
      .filter((item) => item.title.trim() !== "")
      .map((item) => {
        const workItem: Record<string, unknown> = { title: item.title.trim() };
        const labels = item.labels
          .split(",")
          .map((label) => label.trim())
          .filter((label) => label.length > 0);
        if (labels.length > 0) workItem.labels = labels;
        // Dependencies reference other items by TITLE (or key); the server
        // resolves titles to keys and turns unresolvable references into
        // external-dependency timing questions instead of failures.
        const dependencies = item.dependsOn
          .split(",")
          .map((dep) => dep.trim())
          .filter((dep) => dep.length > 0);
        if (dependencies.length > 0) workItem.dependencies = dependencies;
        const hours = Number(item.estimatedHours);
        if (item.estimatedHours.trim() !== "" && Number.isFinite(hours) && hours > 0) {
          // Manual entry only captures a single "expected" hours figure; the
          // optimistic/pessimistic bounds are derived with a fixed +/-50%
          // spread so the triplet invariant (optimistic <= expected <=
          // pessimistic) holds without asking the user for three numbers.
          workItem.estimatedHours = {
            optimistic: Math.round(hours * 0.5 * 100) / 100,
            expected: hours,
            pessimistic: Math.round(hours * 1.5 * 100) / 100,
          };
        }
        return workItem;
      });
  } else {
    candidate.workItemSource =
      values.jiraExternalKeys.length > 0
        ? { provider: "jira", externalKeys: values.jiraExternalKeys }
        : { provider: "jira" };
  }

  return candidate;
}

/**
 * Rebuilds composer state from a stored CreateAnalysisRequest (the
 * analysis's rawInput) so "Back to backlog" / "Edit inputs" restore the
 * FULL submission — backlog text, items, constraints — not just the goal.
 * Defensive: the input is unknown-shaped (legacy rows lack it entirely).
 */
export function composerValuesFromRawInput(raw: unknown): ComposerFormValues | null {
  if (typeof raw !== "object" || raw === null) return null;
  const input = raw as {
    goal?: unknown;
    backlogText?: unknown;
    workItems?: unknown;
    workItemSource?: unknown;
    constraints?: { budgetUsd?: unknown; deadlineWeeks?: unknown; riskTolerance?: unknown };
  };
  if (typeof input.goal !== "string") return null;
  const values = emptyComposerFormValues();
  values.goal = input.goal;
  if (typeof input.backlogText === "string") {
    values.inputMode = "backlog";
    values.backlogText = input.backlogText;
  } else if (Array.isArray(input.workItems) && input.workItems.length > 0) {
    values.inputMode = "structured";
    values.structuredItems = input.workItems.map((item) => {
      const record = (typeof item === "object" && item !== null ? item : {}) as {
        title?: unknown;
        estimatedHours?: { expected?: unknown };
        labels?: unknown;
      };
      const draft = (typeof item === "object" && item !== null ? item : {}) as {
        dependencies?: unknown;
      };
      return {
        title: typeof record.title === "string" ? record.title : "",
        estimatedHours:
          typeof record.estimatedHours?.expected === "number"
            ? String(record.estimatedHours.expected)
            : "",
        labels: Array.isArray(record.labels) ? record.labels.join(", ") : "",
        dependsOn: Array.isArray(draft.dependencies) ? draft.dependencies.join(", ") : "",
      };
    });
  } else if (typeof input.workItemSource === "object" && input.workItemSource !== null) {
    values.inputMode = "jira";
    const source = input.workItemSource as { externalKeys?: unknown };
    values.jiraExternalKeys = Array.isArray(source.externalKeys)
      ? source.externalKeys.filter((key): key is string => typeof key === "string")
      : [];
  }
  const constraints = input.constraints ?? {};
  if (typeof constraints.budgetUsd === "number") values.budgetUsd = String(constraints.budgetUsd);
  if (typeof constraints.deadlineWeeks === "number") values.deadlineWeeks = String(constraints.deadlineWeeks);
  if (
    constraints.riskTolerance === "low" ||
    constraints.riskTolerance === "medium" ||
    constraints.riskTolerance === "high"
  ) {
    values.riskTolerance = constraints.riskTolerance;
  }
  return values;
}

/** Invisible characters that must not count as content (zero-width family). */
const INVISIBLE_CHARS = /[​-‍⁠⁣﻿]/g;

export function visibleLength(text: string): number {
  return text.replace(INVISIBLE_CHARS, "").trim().length;
}

export type FieldErrors = Record<string, string>;

/** Flattens Zod issues into a single message per top-level-ish field path. */
export function fieldErrorsFromIssues(issues: { path: (string | number)[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/**
 * Lightweight, dependency-free mirror of `CreateAnalysisRequestSchema`'s
 * meaningful constraints, for instant client-side feedback before the
 * round trip to the server action (which re-validates authoritatively via
 * the real schema in `./validate.ts`). Kept in sync by hand with:
 * `goal: z.string().min(1)`, the `.refine` requiring exactly one input
 * mode, and `constraints.budgetUsd: z.number().min(0)` /
 * `constraints.deadlineWeeks: z.number().gt(0)`.
 */
/**
 * Missing-work-input message (audit BL-12): a goal-only submit is a
 * validation problem, not an AI malfunction, so it must never reach the
 * LLM path and never surface as an AI error.
 */
export const MISSING_WORK_ITEMS_MESSAGE =
  "Add at least one work item — paste a backlog, enter structured items, or pull from Jira.";

export function validateComposerFormValues(values: ComposerFormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (values.goal.trim() === "") {
    errors.goal = "Goal is required.";
  }

  if (values.inputMode === "backlog" && visibleLength(values.backlogText) === 0) {
    errors.backlogText = MISSING_WORK_ITEMS_MESSAGE;
  }

  if (values.inputMode === "structured") {
    const hasItem = values.structuredItems.some((item) => item.title.trim() !== "");
    if (!hasItem) errors.workItems = MISSING_WORK_ITEMS_MESSAGE;
  }

  if (values.budgetUsd.trim() !== "") {
    const budget = Number(values.budgetUsd);
    if (!Number.isFinite(budget) || budget < 0) {
      errors["constraints.budgetUsd"] = "Budget must be a number greater than or equal to 0.";
    }
  }

  if (values.deadlineWeeks.trim() !== "") {
    const deadline = Number(values.deadlineWeeks);
    if (!Number.isFinite(deadline) || deadline <= 0) {
      errors["constraints.deadlineWeeks"] = "Deadline must be a number greater than 0.";
    }
  }

  return errors;
}
