import { Panel, Spinner } from "@/components/planning/ui";

/**
 * `/planning` is not a page any more — `page.tsx` immediately redirects to
 * `/dashboard`. So this boundary is the ONLY thing a visitor ever sees at
 * `/planning`, and it used to say "Loading planning hub…" above a six-panel
 * grid that matches no page in the product (pass-4 P3: an evaluator sat on
 * this screen and reported waiting for a hub that does not exist).
 *
 * It now says where the visitor is being sent and mirrors the dashboard
 * skeleton they are about to get. The wait itself is dev-server route
 * compilation, not work this route does: `page.tsx` performs no I/O.
 */
export default function PlanningRedirectLoading() {
  return (
    <div className="mx-auto w-full max-w-container-max px-5 py-5 sm:px-6 sm:py-6">
      <div className="mb-stack-md flex items-center gap-2 font-plan-sans text-body-sm text-on-surface-variant">
        <Spinner />
        Taking you to your dashboard…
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
  );
}
