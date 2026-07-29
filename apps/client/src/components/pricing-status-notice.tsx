"use client";

import { useState, useTransition } from "react";
import type { PricingStatus } from "@cba/pricing";

import { Button } from "@/components/planning/ui";
import { AlertIcon, CheckCircleIcon } from "@/components/planning/ui/icons";
import { recheckPricingStatusAction } from "@/lib/pricing-actions";
import {
  PRICING_CHECK_ERROR,
  PRICING_STATUS_COPY,
  pricingCurrentDescription,
} from "@/lib/pricing-status-copy";

/**
 * "Needs attention" entry for model pricing.
 *
 * Renders nothing while pricing is current, so a healthy weekly update is
 * never surfaced as a warning. The action re-reads the authoritative pricing
 * response; the warning is replaced by a confirmation only once the *server*
 * reports `current`, never optimistically.
 */
type CheckedState = {
  status: PricingStatus;
  fetchedAt: string | null;
  error: string | null;
};

export function PricingStatusNotice({
  status: initialStatus,
  fetchedAt: initialFetchedAt,
}: {
  status: PricingStatus;
  fetchedAt: string | null;
}) {
  const [checked, setChecked] = useState<CheckedState | null>(null);
  const [renderedProps, setRenderedProps] = useState({ initialStatus, initialFetchedAt });
  const [isPending, startTransition] = useTransition();

  // A newer server render (revalidation, soft navigation) is authoritative, so
  // any result held from an earlier check is discarded.
  if (
    renderedProps.initialStatus !== initialStatus ||
    renderedProps.initialFetchedAt !== initialFetchedAt
  ) {
    setRenderedProps({ initialStatus, initialFetchedAt });
    setChecked(null);
  }

  function check() {
    startTransition(async () => {
      const result = await recheckPricingStatusAction();

      if (!result.ok) {
        // Older pricing may still be usable; only a genuinely empty dataset
        // stays "unavailable".
        setChecked({
          status: initialStatus === "unavailable" ? "unavailable" : "failed",
          fetchedAt: initialFetchedAt,
          error: PRICING_CHECK_ERROR,
        });
        return;
      }

      setChecked({
        status: result.status,
        fetchedAt: result.fetchedAt,
        error: result.status === "current" ? null : PRICING_CHECK_ERROR,
      });
    });
  }

  const status = checked?.status ?? initialStatus;
  const fetchedAt = checked?.fetchedAt ?? initialFetchedAt;
  const error = isPending ? null : (checked?.error ?? null);
  const copy = PRICING_STATUS_COPY[status];
  const isCurrent = status === "current";

  // Current pricing is shown quietly in the analysis overview instead, so the
  // notice only persists after a check, so that its result can be announced.
  if (isCurrent && !checked) return null;

  const critical = copy.severity === "critical";

  return (
    <section
      aria-labelledby="pricing-status-heading"
      className={`rounded-plan-lg border bg-surface-container-low p-4 ${
        isCurrent ? "border-outline-variant" : critical ? "border-rose/60" : "border-gold/50"
      }`}
    >
      <div className="flex items-start gap-3">
        {isCurrent ? (
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
        ) : (
          <AlertIcon
            className={`mt-0.5 h-4 w-4 shrink-0 ${critical ? "text-rose" : "text-gold"}`}
          />
        )}
        <div className="min-w-0 flex-1">
          <h2
            id="pricing-status-heading"
            className="font-plan-sans text-body-md font-semibold text-on-surface"
          >
            {isCurrent ? "Pricing" : "Needs attention"}
          </h2>
          <div aria-live="polite">
            <p className="mt-1 font-plan-sans text-body-sm font-medium text-on-surface">
              {copy.title}
            </p>
            <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
              {isCurrent ? pricingCurrentDescription(fetchedAt) : copy.description}
            </p>
            {error ? (
              <p className="mt-2 font-plan-sans text-body-sm text-rose">{error}</p>
            ) : null}
          </div>
          {copy.action ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={check}
                pending={isPending}
                className="normal-case tracking-normal"
              >
                {isPending ? (copy.pendingAction ?? copy.action) : copy.action}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
