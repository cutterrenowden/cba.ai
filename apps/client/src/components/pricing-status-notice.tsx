"use client";

import { useState, useTransition } from "react";
import type { PricingStatus } from "@cba/pricing";

import { Button } from "@/components/planning/ui";
import { AlertIcon, CheckCircleIcon } from "@/components/planning/ui/icons";
import { recheckPricingStatusAction } from "@/lib/pricing-actions";
import {
  PRICING_CHECK_ERROR,
  PRICING_STATUS_COPY,
  pricingCheckNoNewerMessage,
  pricingCurrentDescription,
  pricingSnapshotAge,
} from "@/lib/pricing-status-copy";

/**
 * The ONE pricing-freshness banner (audit BL-19): pages render the
 * staleness fact here and nowhere else. Humanized snapshot date with
 * relative age (never a raw ISO timestamp), and "Check for updates"
 * always reports its outcome honestly:
 *
 * - a completed check that found nothing newer says so ("Checked — no
 *   newer pricing has completed…"), it is not dressed up as a failure;
 * - a check that could not complete reports the failure and offers retry;
 * - only a server-confirmed `current` shows the success confirmation.
 *
 * Live-region strategy (audit BL-13): the static title/description are
 * NOT live; only the post-check outcome line is, so assistive tech hears
 * exactly the async result.
 */
type CheckedState = {
  status: PricingStatus;
  fetchedAt: string | null;
  /** Outcome sentence for the live region; null before any check. */
  outcome: string | null;
  outcomeTone: "ok" | "error";
};

export function PricingStatusNotice({
  status: initialStatus,
  fetchedAt: initialFetchedAt,
  showWhenCurrent = false,
  materialityNote,
}: {
  status: PricingStatus;
  fetchedAt: string | null;
  /**
   * Render the quiet current-state card too. The analysis page sets this
   * so the pricing fact has exactly one home in every state; the
   * dashboard keeps the historical render-nothing-when-healthy behavior.
   */
  showWhenCurrent?: boolean;
  /**
   * Optional materiality line (audit BL-19), e.g. "Estimated impact of
   * stale pricing on this analysis's totals: under 1%…" — supplied by
   * pages that have sensitivity data.
   */
  materialityNote?: string;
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
          outcome: PRICING_CHECK_ERROR,
          outcomeTone: "error",
        });
        return;
      }

      setChecked({
        status: result.status,
        fetchedAt: result.fetchedAt,
        outcome:
          result.status === "current"
            ? `Checked — ${pricingCurrentDescription(result.fetchedAt)}`
            : pricingCheckNoNewerMessage(result.fetchedAt),
        outcomeTone: "ok",
      });
    });
  }

  const status = checked?.status ?? initialStatus;
  const fetchedAt = checked?.fetchedAt ?? initialFetchedAt;
  const outcome = isPending ? null : (checked?.outcome ?? null);
  const outcomeTone = checked?.outcomeTone ?? "ok";
  const copy = PRICING_STATUS_COPY[status];
  const isCurrent = status === "current";

  // Healthy pricing stays quiet unless the page wants the fact shown here
  // (or a check outcome needs announcing).
  if (isCurrent && !checked && !showWhenCurrent) return null;

  // Healthy pricing shown-on-request is one quiet line, not a bordered
  // callout with an icon — a box saying "everything is fine" competed with
  // real warnings (information-overload pass). Stale/fallback states keep
  // the full callout below.
  if (isCurrent && !checked && showWhenCurrent) {
    return (
      <p className="font-plan-sans text-body-sm text-on-surface-variant">
        {pricingCurrentDescription(fetchedAt)}
      </p>
    );
  }

  const critical = copy.severity === "critical";
  const age = fetchedAt ? pricingSnapshotAge(fetchedAt) : null;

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
          <p className="mt-1 font-plan-sans text-body-sm font-medium text-on-surface">
            {copy.title}
          </p>
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
            {isCurrent ? pricingCurrentDescription(fetchedAt) : copy.description}
          </p>
          {!isCurrent && age ? (
            // The relative age is computed at render; suppress the
            // hydration warning for the rare day-boundary mismatch.
            <p
              suppressHydrationWarning
              className="mt-1 font-plan-sans text-body-sm text-on-surface-variant"
            >
              Estimates use the pricing snapshot {age}.
            </p>
          ) : null}
          {materialityNote ? (
            <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
              {materialityNote}
            </p>
          ) : null}
          <p aria-live="polite" className="font-plan-sans text-body-sm">
            {outcome ? (
              <span
                className={`mt-2 inline-block ${
                  outcomeTone === "error" ? "text-rose" : "text-on-surface"
                }`}
              >
                {outcome}
              </span>
            ) : null}
          </p>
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
