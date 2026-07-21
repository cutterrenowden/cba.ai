import { PlanningPageHeader, Spinner } from "@/components/planning/ui";

export default function AnalysesListLoading() {
  return (
    <div className="bg-background text-on-surface">
      <PlanningPageHeader eyebrow="Planning" title="Analyses" />
      <div className="flex items-center justify-center py-stack-lg">
        <Spinner className="h-6 w-6 text-gold" />
      </div>
    </div>
  );
}
