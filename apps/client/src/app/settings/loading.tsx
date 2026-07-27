import { Panel, Spinner } from "@/components/planning/ui";

/**
 * Without this, App Router has no instant boundary for `/settings` and leaves
 * the previous page on screen with no feedback for the whole server render
 * (plus the on-demand route compile in `next dev`), which reads as a freeze.
 */
export default function SettingsLoading() {
  return (
    <div className="mx-auto w-full max-w-container-max px-5 py-5 sm:px-6 sm:py-6">
      <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <Spinner />
        Loading settings…
      </div>
      <div className="flex flex-col gap-stack-md">
        <Panel className="h-56 animate-pulse">{null}</Panel>
        <Panel className="h-56 animate-pulse">{null}</Panel>
      </div>
    </div>
  );
}
