/**
 * Pure helpers for the AI cost-rates form on /planning/context.
 *
 * Two jobs, both testable without a server or a browser:
 * 1. `aiCostProfileFromForm` — FormData → `org.aiCostProfile`, or
 *    `undefined` when the customer entered nothing.
 * 2. `contextImportWithAiCostProfile` — merge that profile into the stored
 *    context so it can be re-submitted through the existing context-import
 *    path (there is no field-level context endpoint; import is a whole-
 *    context upsert).
 *
 * Deliberately free of VALUE imports from @cba/contracts: that package's
 * barrel re-exports `fixtures.ts`, which imports `node:fs`, and this module
 * is reachable from a "use client" component. Types are erased and safe —
 * the same rule `context-import-form.tsx` documents. The real
 * `ContextImportSchema` validation happens server-side in `actions.ts`.
 *
 * Honesty constraint that shapes the whole module: an EMPTY profile is not
 * an empty object, it is the absence of a profile. `resolveAiCostProfile`
 * in @cba/core labels rates `customer_input` whenever a profile object is
 * present at all — so submitting `{}` would make the estimate claim the
 * customer supplied rates they never typed. A cleared form removes the key.
 */

import type { AiCostProfile, CompanyContext } from "@cba/contracts";

/**
 * How @cba/core derives the cache rates when they are not supplied
 * (`resolveAiCostProfile`: cache reads ≈ 10% of input, writes ≈ 125%).
 * Restated here only to SHOW the customer what they are overriding; the
 * engine remains the single place the derivation is actually applied.
 */
export const CACHE_READ_SHARE_OF_INPUT = 0.1;
export const CACHE_WRITE_SHARE_OF_INPUT = 1.25;

export type AiCostProfileFormResult =
  | { ok: true; profile: AiCostProfile | undefined }
  | { ok: false; fieldErrors: Record<string, string> };

/** Cache rates the engine would derive from a given input rate. */
export function derivedCacheRates(
  inputPer1M: number | undefined,
): { cacheReadPer1M: number; cacheWritePer1M: number } | null {
  if (inputPer1M === undefined || !Number.isFinite(inputPer1M) || inputPer1M < 0) return null;
  return {
    cacheReadPer1M: inputPer1M * CACHE_READ_SHARE_OF_INPUT,
    cacheWritePer1M: inputPer1M * CACHE_WRITE_SHARE_OF_INPUT,
  };
}

/** "$3.00" / "$0.30" — rates are small, so two decimals are meaningful. */
export function formatRate(value: number): string {
  return `$${value.toFixed(2)}`;
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function aiCostProfileFromForm(formData: FormData): AiCostProfileFormResult {
  const fieldErrors: Record<string, string> = {};

  const money = (name: string): number | undefined => {
    const raw = text(formData, name);
    if (raw === "") return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      fieldErrors[name] = "Enter an amount, or leave the field blank.";
      return undefined;
    }
    if (n < 0) {
      fieldErrors[name] = "Must be zero or more.";
      return undefined;
    }
    return n;
  };

  /** Entered as a percentage a person would say; stored as a 0-1 share. */
  const percent = (name: string): number | undefined => {
    const raw = text(formData, name);
    if (raw === "") return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      fieldErrors[name] = "Enter a percentage, or leave the field blank.";
      return undefined;
    }
    if (n < 0 || n > 100) {
      fieldErrors[name] = "Enter a percentage between 0 and 100.";
      return undefined;
    }
    return n / 100;
  };

  const inputPer1M = money("inputPer1M");
  const outputPer1M = money("outputPer1M");
  const cacheReadPer1M = money("cacheReadPer1M");
  const cacheWritePer1M = money("cacheWritePer1M");
  const discountPct = percent("discountPct");
  const internalComputePerAgentHourUsd = money("internalComputePerAgentHourUsd");
  const subscriptionMonthlyUsd = money("subscriptionMonthlyUsd");
  const subscriptionAttributionPct = percent("subscriptionAttributionPct");
  const committedSpend = text(formData, "committedSpend") !== "";

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const rates: Record<string, number> = {};
  if (inputPer1M !== undefined) rates.inputPer1M = inputPer1M;
  if (outputPer1M !== undefined) rates.outputPer1M = outputPer1M;
  if (cacheReadPer1M !== undefined) rates.cacheReadPer1M = cacheReadPer1M;
  if (cacheWritePer1M !== undefined) rates.cacheWritePer1M = cacheWritePer1M;

  const anythingEntered =
    Object.keys(rates).length > 0 ||
    discountPct !== undefined ||
    internalComputePerAgentHourUsd !== undefined ||
    subscriptionMonthlyUsd !== undefined ||
    subscriptionAttributionPct !== undefined ||
    committedSpend;

  // A cleared form removes the profile rather than storing an empty one —
  // see the module note: an empty object still reads as "customer input".
  if (!anythingEntered) return { ok: true, profile: undefined };

  return {
    ok: true,
    profile: {
      source: "customer_input",
      ...(Object.keys(rates).length > 0 ? { rates } : {}),
      ...(discountPct === undefined ? {} : { discountPct }),
      ...(internalComputePerAgentHourUsd === undefined
        ? {}
        : { internalComputePerAgentHourUsd }),
      ...(subscriptionMonthlyUsd === undefined ? {} : { subscriptionMonthlyUsd }),
      ...(subscriptionAttributionPct === undefined ? {} : { subscriptionAttributionPct }),
      ...(committedSpend ? { committedSpend } : {}),
    } as AiCostProfile,
  };
}

/**
 * The stored context, re-expressed as a context-import payload with only
 * `org.aiCostProfile` changed. Importing is a whole-context upsert, so
 * everything else must be carried through untouched or it would be erased.
 */
export function contextImportWithAiCostProfile(
  context: CompanyContext,
  profile: AiCostProfile | undefined,
): Record<string, unknown> {
  const { aiCostProfile: _replaced, ...orgWithoutProfile } = context.org;
  return {
    schemaVersion: context.schemaVersion,
    org: profile === undefined ? orgWithoutProfile : { ...orgWithoutProfile, aiCostProfile: profile },
    team: context.team,
    work: context.work,
    history: context.history,
  };
}
