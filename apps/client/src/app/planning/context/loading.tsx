import { Panel, Spinner } from "@/components/planning/ui";

export default function ContextHubLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <Spinner />
        Loading company context…
      </div>
      <div className="grid gap-stack-md lg:grid-cols-2">
        <div className="flex flex-col gap-stack-md">
          <Panel className="h-40 animate-pulse">{null}</Panel>
          <Panel className="h-24 animate-pulse">{null}</Panel>
          <Panel className="h-24 animate-pulse">{null}</Panel>
        </div>
        <div className="flex flex-col gap-stack-md">
          <Panel className="h-48 animate-pulse">{null}</Panel>
          <Panel className="h-32 animate-pulse">{null}</Panel>
        </div>
      </div>
    </div>
  );
}
