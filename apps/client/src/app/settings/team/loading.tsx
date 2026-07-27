import { Panel, Spinner } from "@/components/planning/ui";

export default function TeamLoading() {
  return (
    <div className="mx-auto w-full max-w-container-max px-5 py-5 sm:px-6 sm:py-6">
      <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <Spinner />
        Loading team…
      </div>
      <div className="flex flex-col gap-stack-md">
        <Panel className="h-48 animate-pulse">{null}</Panel>
        <Panel className="h-32 animate-pulse">{null}</Panel>
        <Panel className="h-48 animate-pulse">{null}</Panel>
      </div>
    </div>
  );
}
