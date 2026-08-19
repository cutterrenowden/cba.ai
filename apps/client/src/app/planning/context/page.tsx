import { can } from "@cba/api";
import { AppShell } from "@/components/app-shell";
import {
  EmptyState,
  ErrorBanner,
  Panel,
  PermissionDenied,
  PlanningPageHeader,
} from "@/components/planning/ui";
import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import { AiCostProfileForm } from "./ai-cost-profile-form";
import { ContextImportForm } from "./context-import-form";
import {
  AiCostRatesSummary,
  ContextCompletenessCard,
  ContradictoryFactsList,
  contextViewState,
  type ContextViewState,
  MissingFactsList,
  OrgHighlightsPanel,
  TeamHighlightsPanel,
} from "./context-sections";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Company context" };

export default async function ContextHubPage() {
  const user = await requireUser();

  if (!can(user, "viewRecommendations")) {
    return (
      <AppShell user={user}>
        <PlanningPageHeader eyebrow="Planning" title="Company context" />
        <div className="mt-stack-md">
          <PermissionDenied />
        </div>
      </AppShell>
    );
  }

  const canImport = can(user, "manageAssumptions");
  const contextResult = await dataSource.getContext();
  // NOT_FOUND is the normal first-run state (no context imported yet): it
  // onboards with the empty state below rather than an error banner.
  const viewState: ContextViewState = contextViewState(contextResult);

  return (
    <AppShell user={user}>
      <PlanningPageHeader
        eyebrow="Planning"
        title="Company context"
        description="Company goals, team, work, and history that ground every planning analysis, with provenance for every fact."
      />

      {viewState === "error" && !contextResult.ok ? (
        <div className="mt-stack-md">
          <ErrorBanner error={contextResult.error} />
        </div>
      ) : viewState === "empty" || !contextResult.ok ? (
        <div className="mt-stack-md">
          <EmptyState
            title="No context yet"
            description="Import company context to unlock planning analyses. Start from the template below, fill in what you know, and paste it into the import form."
            actionHref="/planning/context/template"
            actionLabel="Download template"
          />
        </div>
      ) : (
        <div className="mt-stack-md grid gap-stack-md lg:grid-cols-2">
          <div className="flex flex-col gap-stack-md">
            <ContextCompletenessCard context={contextResult.data} />
            <MissingFactsList missingFacts={contextResult.data.missingFacts} />
            <ContradictoryFactsList context={contextResult.data} />
          </div>
          <div className="flex flex-col gap-stack-md">
            <OrgHighlightsPanel context={contextResult.data} />
            <TeamHighlightsPanel context={contextResult.data} />
          </div>
        </div>
      )}

      {/* AI cost rates (accuracy pass): the AI estimate on every analysis
          tells the customer to "enter them in the AI cost profile" and links
          here — and until now there was no such field anywhere in the
          product. It sits above the import panel because it is the one part
          of company context an engineering leader is likely to change on its
          own, without re-authoring the whole JSON. */}
      <div className="mt-stack-md" id="ai-cost-profile">
        <Panel title="AI cost rates">
          {contextResult.ok ? (
            <>
              <AiCostRatesSummary profile={contextResult.data.org.aiCostProfile} />
              <div className="mt-stack-md">
                {canImport ? (
                  <AiCostProfileForm profile={contextResult.data.org.aiCostProfile} />
                ) : (
                  <p className="font-plan-sans text-body-sm text-on-surface-variant">
                    Changing AI cost rates requires the finance analyst or admin
                    role. Contact an administrator if these rates are out of date.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="font-plan-sans text-body-sm text-on-surface-variant">
              Import company context first — AI cost rates are saved as part of
              it. Until then, AI work is priced at the provider&apos;s published
              list prices, with cache rates derived from the input rate.
            </p>
          )}
        </Panel>
      </div>

      <div className="mt-stack-md">
        <Panel title="Import context">
          {canImport ? (
            <>
              <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
                Paste JSON matching the context import schema below, or{" "}
                <a
                  href="/planning/context/template"
                  className="text-gold underline-offset-4 hover:underline"
                >
                  download the template
                </a>{" "}
                to see a complete worked example first.
              </p>
              <ContextImportForm />
            </>
          ) : (
            <p className="font-plan-sans text-body-sm text-on-surface-variant">
              Importing context requires the finance analyst or admin role. Contact an
              administrator if company context needs to be updated.
            </p>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
