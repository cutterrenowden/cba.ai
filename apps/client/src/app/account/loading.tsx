import { Panel, PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function AccountLoading() {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader eyebrow="Account" title="Account settings" />
      <div className="py-stack-lg">
        <Panel>
          <div className="flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
            <Spinner />
            Loading account…
          </div>
        </Panel>
      </div>
    </div>
  );
}
