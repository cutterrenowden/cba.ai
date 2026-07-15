import { Panel, PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function ReviewsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <PlanningPageHeader eyebrow="Planning" title="Pending reviews" />
      <div className="mt-stack-md">
        <Panel>
          <div className="flex items-center gap-2 py-stack-md font-plan-sans text-body-sm text-on-surface-variant">
            <Spinner />
            Loading pending reviews…
          </div>
        </Panel>
      </div>
    </div>
  );
}
