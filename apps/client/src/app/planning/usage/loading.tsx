import { Panel, PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function UsageLoading() {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="AI usage & limits"
        description="Month-to-date AI usage against the company's policy limits."
      />
      <div className="py-stack-lg">
        <Panel>
          <div className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
            <Spinner />
            Loading usage summary…
          </div>
        </Panel>
      </div>
    </div>
  );
}
