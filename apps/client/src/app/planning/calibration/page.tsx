import { can, getCalibrationOverview } from "@cba/api";

import { AppShell } from "@/components/app-shell";
import {
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";

import { AccuracySection } from "./calibration-sections";
import { ParameterPanel } from "./ParameterPanel";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Forecast accuracy" };

/**
 * Forecast accuracy: logged outcomes versus what analyses predicted, and
 * the versioned effort-correction parameter with its human approval trail.
 * Reads: viewRecommendations. Propose: logOutcomes. Decide: admin.
 */
export default async function CalibrationPage() {
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Forecast accuracy" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  const overview = await getCalibrationOverview(user);
  // Additive contract fields landing in parallel; safe access keeps this
  // compiling on both sides of that change (absent → render nothing).
  const diagnostics = overview as {
    costBiasFactor?: number | null;
    costResidualFactor?: number | null;
  };

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Forecast accuracy"
        description="How logged outcomes compare with what analyses forecast, and the one approved correction parameter that may follow from them. Log actuals from each analysis page."
      />

      <div className="mt-stack-md flex flex-col gap-stack-lg">
        <AccuracySection
          report={overview.report}
          analysesWithoutOutcome={overview.analysesWithoutOutcome}
          costBiasFactor={diagnostics.costBiasFactor ?? null}
          costResidualFactor={diagnostics.costResidualFactor ?? null}
        />
        <ParameterPanel
          currentParameter={overview.currentParameter}
          proposalCandidate={overview.proposalCandidate}
          parameterHistory={overview.parameterHistory}
          canPropose={can(user, "logOutcomes")}
          canDecide={can(user, "adminSettings")}
        />
      </div>
    </AppShell>
  );
}
