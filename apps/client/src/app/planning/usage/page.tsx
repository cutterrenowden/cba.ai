import { can } from "@cba/api";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import {
  ErrorBanner,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
  ProgressBar,
  StatCard,
  WarningList,
} from "@/components/planning/ui";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "AI usage & limits" };

/**
 * The schema has no explicit "near limit" flag. Judgment-call threshold:
 * flag as near-limit once month-to-date spend reaches 90% of the policy's
 * hard cap (the absolute ceiling, which still applies even when overages
 * are enabled) - see report for this call-out.
 */
const NEAR_LIMIT_THRESHOLD = 0.9;

function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

export default async function UsagePage() {
  const user = await requireUser();

  if (!can(user, "adminSettings")) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader
          eyebrow="Planning"
          title="AI usage & limits"
          description="Month-to-date AI usage against the company's policy limits."
        />
        <div className="py-stack-lg">
          <PermissionDenied description="Only administrators can view usage and policy limits. Contact an administrator if you need this information." />
        </div>
      </div>
    );
  }

  const result = await dataSource.getUsage();

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="AI usage & limits"
        description="Month-to-date AI usage against the company's policy limits."
      />
      <div className="py-stack-lg">
        {!result.ok ? (
          <ErrorBanner error={result.error} />
        ) : (
          (() => {
            const usage = result.data;
            const capRatio = usage.policy.hardCapUsd > 0
              ? usage.monthToDateSuccessfulCostUsd / usage.policy.hardCapUsd
              : 0;
            const nearLimit = capRatio >= NEAR_LIMIT_THRESHOLD;
            const capPct = Math.round(Math.min(1, capRatio) * 100);

            return (
              <div className="space-y-stack-lg">
                <div className="grid gap-stack-sm sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard label="Month-to-date spend" value={formatUsd(usage.monthToDateSuccessfulCostUsd)} />
                  <StatCard label="Included allowance" value={formatUsd(usage.policy.monthlyIncludedUsd)} />
                  <StatCard label="Remaining included" value={formatUsd(usage.remainingIncludedUsd)} />
                  <StatCard label="Hard cap" value={formatUsd(usage.policy.hardCapUsd)} />
                  <StatCard label="Successful calls" value={usage.successfulCalls} />
                  <StatCard label="Failed calls" value={usage.failedCalls} />
                  <StatCard label="Rate limit" value={`${usage.policy.ratePerMinute} / min`} />
                  <StatCard label="Overages" value={usage.policy.overagesEnabled ? "Enabled" : "Disabled"} />
                </div>

                <Panel title="Spend vs. hard cap">
                  <ProgressBar
                    value={capRatio}
                    variant={nearLimit ? "rose" : "gold"}
                    label="AI spend vs hard cap"
                  />
                  <p
                    className={`mt-stack-sm font-plan-sans text-body-sm ${
                      nearLimit ? "text-rose" : "text-on-surface-variant"
                    }`}
                  >
                    {formatUsd(usage.monthToDateSuccessfulCostUsd)} of {formatUsd(usage.policy.hardCapUsd)} spent
                    this month ({capPct}% of the hard cap).
                  </p>
                  {nearLimit ? (
                    <div className="mt-stack-sm">
                      <WarningList
                        warnings={[
                          `Month-to-date spend has reached ${capPct}% of the hard cap. ${
                            usage.policy.overagesEnabled
                              ? "Overages are enabled but AI calls will stop once the hard cap is reached."
                              : "Overages are disabled - AI calls will be rejected once the hard cap is reached."
                          }`,
                        ]}
                      />
                    </div>
                  ) : null}
                </Panel>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
