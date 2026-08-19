"use server";

import { can } from "@cba/api";
import { ContextImportSchema } from "@cba/contracts";
// Static import (not `loadFixture`): the fixture must be inlined into the
// server bundle - the production standalone image has no fixtures directory.
import contextImportTemplateJson from "@cba/contracts/fixtures/context-import-template.json";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";

import { DEMO_ANALYSIS_REQUEST, DEMO_DEADLINE_ANALYSIS_REQUEST } from "./demo-data";

/**
 * "Load demo project": runs the sample client-portal analyses through the
 * exact same `/api/v1` contracts as a real one (no special backend path),
 * so everything downstream - scenario cards, review gate, export block,
 * audit log - behaves exactly as it would with real data.
 *
 * Two analyses load (audit BL-37): the flagship reviewer-bound program,
 * then the deadline-bound rebuild where the constraint bites (AI-heavy
 * rejected for the 16-week deadline, >25% duration spread across mixes).
 * The deadline-bound one is created second and is where the user lands,
 * so the first demo analysis a manager opens shows the timeline drama.
 *
 * Best-effort context import first: when the role may manage assumptions
 * and no context exists yet, the worked-example context template is
 * imported so completeness/capacity screens have something to show. Roles
 * without that permission still get the analysis (structured items are
 * fully deterministic and do not require context).
 */
export async function loadDemoProjectAction(): Promise<void> {
  const user = await requireUser();

  if (!can(user, "runAnalysis")) {
    redirect(
      `/dashboard?demoError=${encodeURIComponent("Your role cannot run analyses. Ask a manager, finance analyst, or admin to load the demo.")}`,
    );
  }

  if (can(user, "manageAssumptions")) {
    const existing = await dataSource.getContext();
    if (!existing.ok && existing.error.code === "NOT_FOUND") {
      const template = ContextImportSchema.safeParse(contextImportTemplateJson);
      if (template.success) {
        // Best-effort: a failed import must not block the demo analysis.
        await dataSource.importContext(template.data);
      }
    }
  }

  const flagship = await dataSource.createAnalysis(DEMO_ANALYSIS_REQUEST);
  if (!flagship.ok) {
    redirect(`/dashboard?demoError=${encodeURIComponent(flagship.error.message)}`);
  }

  const deadlineBound = await dataSource.createAnalysis(DEMO_DEADLINE_ANALYSIS_REQUEST);
  if (!deadlineBound.ok) {
    // The flagship loaded; land there rather than failing the whole demo.
    redirect(`/planning/analyses/${encodeURIComponent(flagship.data.id)}`);
  }
  redirect(`/planning/analyses/${encodeURIComponent(deadlineBound.data.id)}`);
}
