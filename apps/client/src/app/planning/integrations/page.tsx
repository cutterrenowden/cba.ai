import { can } from "@cba/api";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { ErrorBanner, PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";

import { IntegrationsJiraCard } from "./integrations-jira-card";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Jira integration" };

export default async function IntegrationsPage() {
  const user = await requireUser();

  if (!can(user, "manageIntegrations")) {
    return (
      <div className="bg-background text-on-surface">
        <PlanningPageHeader
          eyebrow="Planning"
          title="Jira integration"
          description="Connect external systems to the planning engine."
        />
        <div className="py-stack-lg">
          <PermissionDenied description="Only administrators can manage integrations. Contact an administrator if you need Jira connected." />
        </div>
      </div>
    );
  }

  const result = await dataSource.getIntegrations();

  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="Jira integration"
        description="Connect Jira to pull backlog issues into planning analyses as normalized work items."
      />
      <div className="py-stack-lg">
        {result.ok ? (
          <IntegrationsJiraCard
            demoPrefill={
              process.env.DEMO_JIRA === "1"
                ? {
                    baseUrl: "https://meridian-demo.atlassian.net",
                    email: "planning-bot@meridian.example",
                    apiToken: "demo-mode-token",
                  }
                : undefined
            }
            initialStatus={result.data.integrations.find((integration) => integration.provider === "jira")}
          />
        ) : (
          <ErrorBanner error={result.error} />
        )}
      </div>
    </div>
  );
}
