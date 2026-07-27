import { Panel, Spinner } from "@/components/planning/ui";

/**
 * The dashboard fans out to several `/api/v1` reads, so it is the slowest
 * route to render and the one most in need of an instant boundary. It paints
 * its own background for the same reason `dashboard/page.tsx` does: the
 * shared `<body>` is still legacy-themed.
 */
export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <div className="mx-auto w-full max-w-container-max px-5 py-5 sm:px-6 sm:py-6">
        <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
          <Spinner />
          Loading dashboard…
        </div>
        <div className="flex flex-col gap-stack-md">
          <Panel className="h-32 animate-pulse">{null}</Panel>
          <div className="grid gap-stack-md md:grid-cols-2">
            <Panel className="h-48 animate-pulse">{null}</Panel>
            <Panel className="h-48 animate-pulse">{null}</Panel>
          </div>
          <Panel className="h-40 animate-pulse">{null}</Panel>
        </div>
      </div>
    </div>
  );
}
