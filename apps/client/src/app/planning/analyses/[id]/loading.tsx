import { Panel, PlanningPageHeader, Spinner } from "@/components/planning/ui";

/**
 * Route-level loading state for the analysis detail page (audit BL-13):
 * a skeleton shaped like the final layout (overview panel + scenario
 * cards) plus an explicit computing message, so navigating to an analysis
 * that is still being prepared never shows a blank page with only the
 * header. The `Spinner` primitive carries `role="status"` so the loading
 * state is announced to assistive tech. The pulse animation is decorative
 * and marked aria-hidden.
 *
 * `min-h-screen` reserves at least a viewport of height (audit
 * 08-performance-motion-10): the streamed page is always taller than the
 * skeleton was, so the footer rendered inside the first viewport was
 * pushed out when content arrived — the client's largest layout shift
 * (CLS 0.0544). Layout reservation only; nothing about timing changes.
 */
export default function AnalysisDetailLoading() {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <PlanningPageHeader eyebrow="Planning" title="Analysis" />
      <div className="flex flex-col gap-stack-lg py-stack-lg">
        <div className="flex items-center gap-3 font-plan-sans text-body-sm text-on-surface-variant">
          <Spinner className="h-5 w-5 text-gold" />
          Loading analysis — scenario routes, costs, and constraints…
        </div>
        <Panel>
          <div aria-hidden="true">
            <div className="h-4 w-40 animate-pulse rounded-plan bg-surface-container-high" />
            <div className="mt-stack-md grid grid-cols-1 gap-stack-md md:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-3 w-24 animate-pulse rounded-plan bg-surface-container-high" />
                  <div className="h-6 w-32 animate-pulse rounded-plan bg-surface-container-high" />
                </div>
              ))}
            </div>
          </div>
        </Panel>
        {[0, 1].map((i) => (
          <Panel key={i}>
            <div aria-hidden="true">
              <div className="h-5 w-56 animate-pulse rounded-plan bg-surface-container-high" />
              <div className="mt-stack-md h-2 w-full animate-pulse rounded-plan bg-surface-container-high" />
              <div className="mt-stack-sm h-2 w-3/4 animate-pulse rounded-plan bg-surface-container-high" />
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
