/**
 * Where each editable input a version ran on CAME FROM.
 *
 * Client-safe by construction: the edit panel is a client component, and
 * `version-note.ts` reaches into `@cba/api` for `describeOverrides`, which
 * drags `node:crypto` into the browser bundle. Same lineage walk, no server
 * dependency — the two modules cannot disagree about which version a
 * setting came from because they apply the identical claim-as-you-walk
 * rule over the identical chain.
 */
import type { RecomputeOverrides } from "@cba/contracts";

/** A minimal row shape — the analyses list and a full analysis both fit. */
export interface VersionChainEntry {
  id: string;
  parentId?: string | null;
  overrides?: RecomputeOverrides | null;
}

function declaredKeys(overrides: RecomputeOverrides | null | undefined): string[] {
  if (!overrides) return [];
  return Object.entries(overrides)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key);
}

/**
 * WHERE a value the analysis used came from — the answer "(current)" was
 * being asked to give and could not.
 *
 * The edit panel promises "These fields show the values this analysis
 * actually used", then marked its own first option "(current)" for scope
 * and AI tooling regardless of the analysis. A page headed "RECOMMENDED
 * PLAN — REDUCED SCOPE — 70% SCOPE" offered "Full scope (current)"
 * pre-selected, so choosing the real current value was a no-op and choosing
 * the different one was refused with "Change at least one input before
 * recomputing" (evaluator P1). The VALUE now comes from
 * `AnalysisResponse.inputsUsed`; this names its SOURCE so the two can never
 * be conflated again — and so a workspace default is never labelled current
 * when it differs from what ran.
 */
export type InputSourceKind =
  /** Set on THIS version's own recompute. */
  | "changed_here"
  /** Set on an earlier version and still in force. */
  | "inherited"
  /** Entered by the customer in the composer when the analysis was created. */
  | "entered_by_customer"
  /** Read off the company profile / company context. */
  | "company_settings"
  /** Nothing was declared anywhere; the engine's own default applied. */
  | "workspace_default";

export interface InputSource {
  kind: InputSourceKind;
  /** Version label of the ancestor that declared it (kind "inherited"). */
  fromVersionLabel: string | null;
}

/** Editable inputs whose provenance the edit panel labels. */
export type EditableInputKey =
  | "budgetUsd"
  | "deadlineWeeks"
  | "riskTolerance"
  | "scopePct"
  | "aiToolingAvailable"
  | "reviewCapacityHoursPerWeek"
  | "laborRateMultiplier";

/** Fallback when no version in the chain declared the key. */
const ORIGIN_WHEN_UNDECLARED: Record<EditableInputKey, InputSourceKind> = {
  // Budget/deadline/risk are composer fields: when nothing overrode them,
  // they are what the customer submitted (or, for risk with no submitted
  // value, the company's configured tolerance — resolved by the caller,
  // which knows whether the submission carried one).
  budgetUsd: "entered_by_customer",
  deadlineWeeks: "entered_by_customer",
  riskTolerance: "company_settings",
  // No scope target was ever declared: the engine planned the full backlog.
  scopePct: "workspace_default",
  // AI availability with no declaration is a fact about the company's
  // configured resource profiles, not a customer choice.
  aiToolingAvailable: "company_settings",
  reviewCapacityHoursPerWeek: "company_settings",
  laborRateMultiplier: "company_settings",
};

/**
 * The nearest declaration of each editable input, walking this version then
 * its ancestors — the same claim-as-you-walk rule `versionOverrideNote`
 * uses, so the banner and the panel can never disagree about which version
 * a setting came from.
 */
export function inputSources(input: {
  analysis: VersionChainEntry;
  chain: readonly VersionChainEntry[];
  versionLabels?: Record<string, string | undefined>;
  /**
   * Whether the ORIGINAL submission carried a value for the key (from
   * `rawInput.constraints`). Only consulted when no version declared it.
   */
  submitted?: Partial<Record<EditableInputKey, boolean>>;
}): Record<EditableInputKey, InputSource> {
  const { analysis, chain, versionLabels = {}, submitted = {} } = input;
  const keys = Object.keys(ORIGIN_WHEN_UNDECLARED) as EditableInputKey[];
  const byId = new Map(chain.map((entry) => [entry.id, entry]));

  const resolved = {} as Record<EditableInputKey, InputSource>;
  const own = new Set(declaredKeys(analysis.overrides));
  const pending: EditableInputKey[] = [];
  for (const key of keys) {
    if (own.has(key)) resolved[key] = { kind: "changed_here", fromVersionLabel: null };
    else pending.push(key);
  }

  const visited = new Set<string>([analysis.id]);
  let cursor = analysis.parentId ? byId.get(analysis.parentId) : undefined;
  while (cursor && !visited.has(cursor.id) && pending.length > 0) {
    visited.add(cursor.id);
    const declared = new Set(declaredKeys(cursor.overrides));
    for (let index = pending.length - 1; index >= 0; index -= 1) {
      const key = pending[index];
      if (!declared.has(key)) continue;
      resolved[key] = { kind: "inherited", fromVersionLabel: versionLabels[cursor.id] ?? null };
      pending.splice(index, 1);
    }
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }

  for (const key of pending) {
    resolved[key] = { kind: undeclaredOrigin(key, submitted[key]), fromVersionLabel: null };
  }
  return resolved;
}

/**
 * No version declared this key, so the value came in with the analysis. The
 * composer fields are the only ones where "the customer typed it" is even
 * possible; when the submission carried nothing, budget and deadline are
 * genuinely unset rather than a company setting.
 */
function undeclaredOrigin(
  key: EditableInputKey,
  wasSubmitted: boolean | undefined,
): InputSourceKind {
  if (wasSubmitted === true) return "entered_by_customer";
  if (wasSubmitted === false && (key === "budgetUsd" || key === "deadlineWeeks")) {
    return "workspace_default";
  }
  return ORIGIN_WHEN_UNDECLARED[key];
}

/**
 * The customer-readable sentence for a source. Deliberately never the word
 * "current": the panel's own value line already says the number, and
 * "current" was what let a workspace default masquerade as the value in
 * force.
 */
export function inputSourceText(source: InputSource): string {
  switch (source.kind) {
    case "changed_here":
      return "Used by this analysis — changed on this version";
    case "inherited":
      return source.fromVersionLabel
        ? `Used by this analysis — carried forward from ${source.fromVersionLabel}`
        : "Used by this analysis — carried forward from an earlier version";
    case "entered_by_customer":
      return "Used by this analysis — entered by you when you submitted it";
    case "company_settings":
      return "Used by this analysis — derived from company settings";
    case "workspace_default":
      return "Used by this analysis — workspace default (nothing was set)";
  }
}

/**
 * The compounded labor-rate multiplier in force, and the versions that set
 * it. Multipliers COMPOUND across a lineage (each recompute re-applies its
 * own on top of the parent's already-scaled profiles), so the nearest
 * declaration alone understates what the analysis is actually priced at.
 */
export function compoundedLaborRateMultiplier(input: {
  analysis: VersionChainEntry;
  chain: readonly VersionChainEntry[];
  versionLabels?: Record<string, string | undefined>;
}): { factor: number; fromVersionLabels: string[] } {
  const { analysis, chain, versionLabels = {} } = input;
  const byId = new Map(chain.map((entry) => [entry.id, entry]));
  let factor = 1;
  const labels: string[] = [];
  const visited = new Set<string>();
  let cursor: VersionChainEntry | undefined = analysis;
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    const value = cursor.overrides?.laborRateMultiplier;
    if (typeof value === "number") {
      factor *= value;
      const label = cursor.id === analysis.id ? null : (versionLabels[cursor.id] ?? null);
      if (label) labels.push(label);
    }
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }
  return { factor: Math.round(factor * 1_000_000) / 1_000_000, fromVersionLabels: labels };
}

// ---------------------------------------------------------------------------
// Before → after, from the values two versions actually used
// ---------------------------------------------------------------------------

/**
 * What genuinely changed between a parent version and its child, computed
 * by COMPARING WHAT EACH ONE RAN ON — never by reading the child's stored
 * override record.
 *
 * That distinction is the whole point. The lineage banner printed
 * `describeOverrides(overrides)` as "changed in this version", so a version
 * announced "AI tooling available" purely because the key was present in
 * the request, while its figures were identical to its parent's and its
 * hero still read "AI's role: none — implementation in this plan is
 * all-human" (evaluator P0). A diff of the values in force cannot say that:
 * if nothing moved, there is nothing to print.
 *
 * Both sides come from `AnalysisResponse.inputsUsed`, so absence (legacy
 * rows) yields an empty list rather than a guess.
 */
export interface InputsUsedSummary {
  budgetUsd: number | null;
  deadlineWeeks: number | null;
  riskTolerance: string;
  scopePct: number;
  aiToolingAvailable: boolean;
  reviewCapacityHoursPerWeek: number | null;
}

const usd = (value: number | null) =>
  value === null ? "none" : `$${Math.round(value).toLocaleString("en-US")}`;
const weeks = (value: number | null) =>
  value === null ? "none" : `${Math.round(value * 10) / 10} weeks`;
const hours = (value: number | null) =>
  value === null ? "not declared" : `${Math.round(value * 10) / 10} h/week`;
const pct = (value: number) => `${Math.round(value * 100)}%`;

export function inputsUsedDelta(
  before: InputsUsedSummary | null | undefined,
  after: InputsUsedSummary | null | undefined,
): string[] {
  if (!before || !after) return [];
  const parts: string[] = [];
  const add = (label: string, from: string, to: string) => {
    if (from !== to) parts.push(`${label}: ${from} → ${to}`);
  };
  add("Budget", usd(before.budgetUsd), usd(after.budgetUsd));
  add("Deadline", weeks(before.deadlineWeeks), weeks(after.deadlineWeeks));
  add("Risk tolerance", before.riskTolerance, after.riskTolerance);
  add("Scope target", pct(before.scopePct), pct(after.scopePct));
  add(
    "AI tooling",
    before.aiToolingAvailable ? "available" : "unavailable",
    after.aiToolingAvailable ? "available" : "unavailable",
  );
  add(
    "Review capacity",
    hours(before.reviewCapacityHoursPerWeek),
    hours(after.reviewCapacityHoursPerWeek),
  );
  return parts;
}
