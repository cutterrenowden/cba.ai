import { PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function AnalysesListLoading() {
  // min-h-screen reserves the height the loaded list will occupy so the
  // footer is not pushed out of the viewport when rows stream in (audit
  // 08-performance-motion-08/-10 — layout reservation only).
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <PlanningPageHeader eyebrow="Planning" title="Analyses" />
      <div className="flex items-center justify-center py-stack-lg">
        <Spinner className="h-6 w-6 text-gold" />
      </div>
    </div>
  );
}
