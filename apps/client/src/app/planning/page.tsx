import { can } from "@cba/api";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import {
  Banner,
  ErrorBanner,
  Panel,
  PlanningPageHeader,
  PricingFreshnessBadge,
  StatCard,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

type QuickLink = { href: string; label: string; description: string };

const QUICK_LINKS: QuickLink[] = [
  {
    href: "/planning/context",
    label: "Context",
    description: "Company goals, team, work, and history that ground every plan.",
  },
  {
    href: "/planning/analyses",
    label: "Analyses",
    description: "Run and review cost/timeline/staffing scenarios for a goal.",
  },
  {
    href: "/planning/capacity",
    label: "Capacity",
    description: "Role-level utilization, bottlenecks, and intern planning.",
  },
  {
    href: "/planning/reviews",
    label: "Reviews",
    description: "Recommendations awaiting human approval.",
  },
  {
    href: "/planning/reports",
    label: "Reports",
    description: "Previously exported decision-support reports.",
  },
];

function QuickLinkCard({ link }: { link: QuickLink }) {
  return (
    <Link href={link.href} className="block">
      <Panel
        title={link.label}
        className="h-full transition-colors hover:border-gold"
      >
        <p className="font-plan-sans text-body-sm text-on-surface-variant">
          {link.description}
        </p>
      </Panel>
    </Link>
  );
}

function currencyUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

function SectionRow({ children }: { children: ReactNode }) {
  return <div className="mt-stack-md">{children}</div>;
}

export default async function PlanningHubPage() {
  const user = await requireUser();
  const isAdmin = can(user, "adminSettings");
  const canManageIntegrations = can(user, "manageIntegrations");

  const pricingResult = await dataSource.getPricingModels();
  const usageResult = isAdmin ? await dataSource.getUsage() : null;

  const adminLinks: QuickLink[] = [
    ...(canManageIntegrations
      ? [
          {
            href: "/planning/integrations",
            label: "Integrations",
            description: "Connect and sync Jira as a backlog source.",
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            href: "/planning/usage",
            label: "Usage",
            description: "Month-to-date AI usage against your plan's limits.",
          },
        ]
      : []),
  ];

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Planning hub"
        description="Decision support for staffing, cost, and timeline planning. Every number here is advisory — human review is required for staffing and financial decisions."
      />
      <SectionRow>
        <Banner />
      </SectionRow>

      <SectionRow>
        {pricingResult.ok ? (
          <PricingFreshnessBadge
            fetchedAt={pricingResult.data.fetchedAt}
            isStale={pricingResult.data.isStale}
          />
        ) : (
          <ErrorBanner error={pricingResult.error} />
        )}
      </SectionRow>

      {isAdmin ? (
        <SectionRow>
          {usageResult && usageResult.ok ? (
            <div className="grid gap-stack-md md:grid-cols-4">
              <StatCard
                label="Month-to-date cost"
                value={currencyUsd(usageResult.data.monthToDateSuccessfulCostUsd)}
                hint={`of ${currencyUsd(usageResult.data.policy.monthlyIncludedUsd)} included`}
              />
              <StatCard
                label="Remaining included"
                value={currencyUsd(usageResult.data.remainingIncludedUsd)}
              />
              <StatCard
                label="Successful calls"
                value={usageResult.data.successfulCalls}
              />
              <StatCard
                label="Failed calls"
                value={usageResult.data.failedCalls}
              />
            </div>
          ) : usageResult && !usageResult.ok ? (
            <ErrorBanner error={usageResult.error} />
          ) : null}
        </SectionRow>
      ) : null}

      <SectionRow>
        <div className="grid gap-stack-md md:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((link) => (
            <QuickLinkCard key={link.href} link={link} />
          ))}
          {adminLinks.map((link) => (
            <QuickLinkCard key={link.href} link={link} />
          ))}
        </div>
      </SectionRow>
    </AppShell>
  );
}
