"use client";

import type { AiCostProfile } from "@cba/contracts";
import { useActionState, useState } from "react";

import {
  Banner,
  Button,
  Checkbox,
  ErrorBanner,
  FormField,
  Input,
} from "@/components/planning/ui";

import { saveAiCostProfileAction, type AiCostProfileActionState } from "./actions";
import { derivedCacheRates, formatRate } from "./ai-cost-profile";

// Idle form state lives here, not in `./actions`: a module-level "use server"
// file may only export async functions. Types are erased and stay importable.
const IDLE_STATE: AiCostProfileActionState = { status: "idle" };

/** 0.15 → "15" for display; blank when the share was never set. */
function sharePercent(value: number | undefined): string {
  if (value === undefined) return "";
  return String(Math.round(value * 10000) / 100);
}

function amount(value: number | undefined): string {
  return value === undefined ? "" : String(value);
}

function toNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Edits `org.aiCostProfile` — the "AI cost profile" every analysis's
 * estimate points the customer at, and which until now had no surface at
 * all. Saves by re-submitting the stored context through the existing
 * import action (see `saveAiCostProfileAction` for why that route).
 *
 * Everything is optional. A blank rate is not zero: it falls back to the
 * provider's published price for the model on the plan, and the cache rates
 * fall back to a derivation off the input rate. The form states which
 * derivation applies, with the actual number, so a customer can see what
 * they would be overriding before they override it.
 */
export function AiCostProfileForm({ profile }: { profile?: AiCostProfile | null }) {
  const [state, formAction, pending] = useActionState(saveAiCostProfileAction, IDLE_STATE);

  const [inputRate, setInputRate] = useState(amount(profile?.rates?.inputPer1M));
  const [cacheRead, setCacheRead] = useState(amount(profile?.rates?.cacheReadPer1M));
  const [cacheWrite, setCacheWrite] = useState(amount(profile?.rates?.cacheWritePer1M));

  const derived = derivedCacheRates(toNumber(inputRate));
  const fieldErrors = state.fieldErrors;

  function derivedHint(kind: "read" | "write"): string {
    const share = kind === "read" ? "10%" : "125%";
    if (derived === null) {
      return `Blank uses ${share} of the input rate. With no input rate above either, the provider's published price for the model on the plan is used.`;
    }
    const value = kind === "read" ? derived.cacheReadPer1M : derived.cacheWritePer1M;
    return `Blank uses ${share} of your input rate — ${formatRate(value)} per million. Enter a figure to replace that.`;
  }

  return (
    <form action={formAction}>
      <p className="mb-stack-sm max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        What your company actually pays for AI. Every field is optional, and
        anything you leave blank falls back to the provider&apos;s published
        price for the model on the plan. Token rates are per million tokens,
        before any discount.
      </p>

      <div className="grid gap-stack-md md:grid-cols-2">
        <FormField
          label="Input tokens — $ per million"
          htmlFor="inputPer1M"
          hint="Your contracted rate for prompt tokens."
          error={fieldErrors?.inputPer1M}
        >
          <Input
            id="inputPer1M"
            name="inputPer1M"
            type="number"
            min="0"
            step="any"
            value={inputRate}
            onChange={(event) => setInputRate(event.target.value)}
            aria-invalid={fieldErrors?.inputPer1M ? true : undefined}
          />
        </FormField>

        <FormField
          label="Output tokens — $ per million"
          htmlFor="outputPer1M"
          hint="Your contracted rate for generated tokens, including billed reasoning."
          error={fieldErrors?.outputPer1M}
        >
          <Input
            id="outputPer1M"
            name="outputPer1M"
            type="number"
            min="0"
            step="any"
            defaultValue={amount(profile?.rates?.outputPer1M)}
            aria-invalid={fieldErrors?.outputPer1M ? true : undefined}
          />
        </FormField>

        <FormField
          label="Cache reads — $ per million"
          htmlFor="cacheReadPer1M"
          hint={derivedHint("read")}
          error={fieldErrors?.cacheReadPer1M}
        >
          <Input
            id="cacheReadPer1M"
            name="cacheReadPer1M"
            type="number"
            min="0"
            step="any"
            value={cacheRead}
            onChange={(event) => setCacheRead(event.target.value)}
            aria-invalid={fieldErrors?.cacheReadPer1M ? true : undefined}
          />
        </FormField>

        <FormField
          label="Cache writes — $ per million"
          htmlFor="cacheWritePer1M"
          hint={derivedHint("write")}
          error={fieldErrors?.cacheWritePer1M}
        >
          <Input
            id="cacheWritePer1M"
            name="cacheWritePer1M"
            type="number"
            min="0"
            step="any"
            value={cacheWrite}
            onChange={(event) => setCacheWrite(event.target.value)}
            aria-invalid={fieldErrors?.cacheWritePer1M ? true : undefined}
          />
        </FormField>

        <FormField
          label="Enterprise discount (%)"
          htmlFor="discountPct"
          hint="A negotiated discount applied to provider token spend. Leave blank if you pay the rates above as they stand."
          error={fieldErrors?.discountPct}
        >
          <Input
            id="discountPct"
            name="discountPct"
            type="number"
            min="0"
            max="100"
            step="any"
            defaultValue={sharePercent(profile?.discountPct)}
            aria-invalid={fieldErrors?.discountPct ? true : undefined}
          />
        </FormField>

        <FormField
          label="Internal inference — $ per agent-hour"
          htmlFor="internalComputePerAgentHourUsd"
          hint="What an hour of your own hosted inference costs, if you run models yourself. Leave blank if all AI work goes to a provider."
          error={fieldErrors?.internalComputePerAgentHourUsd}
        >
          <Input
            id="internalComputePerAgentHourUsd"
            name="internalComputePerAgentHourUsd"
            type="number"
            min="0"
            step="any"
            defaultValue={amount(profile?.internalComputePerAgentHourUsd)}
            aria-invalid={fieldErrors?.internalComputePerAgentHourUsd ? true : undefined}
          />
        </FormField>

        <FormField
          label="AI subscription — $ per month"
          htmlFor="subscriptionMonthlyUsd"
          hint="Fixed monthly platform or seat cost for AI delivery tooling."
          error={fieldErrors?.subscriptionMonthlyUsd}
        >
          <Input
            id="subscriptionMonthlyUsd"
            name="subscriptionMonthlyUsd"
            type="number"
            min="0"
            step="any"
            defaultValue={amount(profile?.subscriptionMonthlyUsd)}
            aria-invalid={fieldErrors?.subscriptionMonthlyUsd ? true : undefined}
          />
        </FormField>

        <FormField
          label="Share of that subscription one project carries (%)"
          htmlFor="subscriptionAttributionPct"
          hint="Leave blank and the whole monthly subscription is charged to each project's estimate."
          error={fieldErrors?.subscriptionAttributionPct}
        >
          <Input
            id="subscriptionAttributionPct"
            name="subscriptionAttributionPct"
            type="number"
            min="0"
            max="100"
            step="any"
            defaultValue={sharePercent(profile?.subscriptionAttributionPct)}
            aria-invalid={fieldErrors?.subscriptionAttributionPct ? true : undefined}
          />
        </FormField>
      </div>

      <label className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface">
        <Checkbox
          name="committedSpend"
          value="true"
          defaultChecked={profile?.committedSpend ?? false}
        />
        Provider tokens are already covered by a committed-spend agreement
      </label>
      <p className="mb-stack-md max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        Tick that and estimates keep reporting the full attributable cost, but
        separate out what this work adds on top of spend you have already
        committed to.
      </p>

      <p className="mb-stack-md max-w-3xl font-plan-sans text-body-sm text-on-surface-variant">
        Cache reads are usually the largest single category in an agent&apos;s
        token bill, so entering the real cache rates is worth doing if you
        have them. Clearing every field above removes the profile entirely and
        returns every figure to published list prices — a blank profile is
        never treated as rates you supplied.
      </p>

      {state.status === "error" && state.apiError ? (
        <ErrorBanner error={state.apiError} />
      ) : null}
      {state.status === "success" ? (
        <Banner>
          {state.cleared
            ? "AI cost rates cleared. Estimates return to the provider's published prices."
            : "AI cost rates saved. New analyses price AI work with them; recompute an existing analysis to apply them there."}
        </Banner>
      ) : null}

      <div className="flex items-center gap-stack-sm">
        <Button type="submit" variant="secondary" pending={pending}>
          Save AI cost rates
        </Button>
      </div>
    </form>
  );
}
