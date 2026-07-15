import { can } from "@cba/api";

import { ErrorBanner, PermissionDenied, PlanningPageHeader } from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

import { NewAnalysisForm } from "./NewAnalysisForm";

export default async function NewAnalysisPage() {
  const user = await requireUser();

  if (!can(user, "runAnalysis")) {
    return (
      <div className="bg-black text-on-surface">
        <PlanningPageHeader eyebrow="Planning" title="New analysis" />
        <div className="py-stack-lg">
          <PermissionDenied />
        </div>
      </div>
    );
  }

  const workItemsResult = await dataSource.getWorkItems();

  return (
    <div className="bg-black text-on-surface">
      <PlanningPageHeader
        eyebrow="Planning"
        title="New analysis"
        description="Describe the work and constraints for a new cost-benefit analysis. Human review is required before staffing/financial decisions are acted on."
      />

      <div className="py-stack-lg">
        {!workItemsResult.ok ? <ErrorBanner error={workItemsResult.error} /> : null}
        <NewAnalysisForm workItems={workItemsResult.ok ? workItemsResult.data.items : []} />
      </div>
    </div>
  );
}
