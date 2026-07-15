import { Panel, Spinner } from "@/components/planning/ui";

export default function PlanningHubLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <Spinner />
        Loading planning hub…
      </div>
      <div className="grid gap-stack-md md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Panel key={index} className="h-32 animate-pulse">
            {null}
          </Panel>
        ))}
      </div>
    </div>
  );
}
