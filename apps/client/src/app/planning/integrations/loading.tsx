import { Panel, PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function IntegrationsLoading() {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="Jira integration"
        description="Connect Jira to pull backlog issues into planning analyses as normalized work items."
      />
      <div className="py-stack-lg">
        <Panel>
          <div className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
            <Spinner />
            Loading integration status…
          </div>
        </Panel>
      </div>
    </div>
  );
}
