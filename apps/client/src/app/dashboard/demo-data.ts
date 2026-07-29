import {
  loadFixture,
  type CreateAnalysisRequest,
  type WorkItemInput,
} from "@cba/contracts";

/**
 * The "Load demo project" sample comes from the shared `demo-backlog`
 * contracts fixture (also seeded as synced work items by the local seed),
 * so the dashboard demo, the capacity board's absorption ceiling, and the
 * work-items list all tell one story:
 *
 * - the org's review rotation supports only ~77% of the review load full
 *   agent execution would create (reviewer-bound ceiling on /planning/capacity;
 *   reviewer-bound plans stretch rather than reject)
 * - the AI-heavy scenario costs ~5x less than engineer-only (~$21k vs ~$111k;
 *   symmetric accounting incl. human-rate rework of agent output - see
 *   docs/cost-model.md) but delivers in almost exactly the same number of
 *   weeks - the timeline is reviewer-bound, not effort-bound (the engine
 *   says so on the scenario card)
 * - recompute with reviewerCapacityMultiplier 2 ("staff the rotation") shows
 *   agent plans actually paying off in schedule, not just cost
 *
 * Deterministic: structured items never touch the LLM.
 *
 * Server-only: imported by the "use server" dashboard action.
 */

interface DemoBacklogFixture {
  data: {
    goal: string;
    constraints: CreateAnalysisRequest["constraints"];
    items: Array<WorkItemInput & { externalKey: string }>;
  };
}

const fixture = loadFixture("demo-backlog") as DemoBacklogFixture;

export const DEMO_ANALYSIS_REQUEST: CreateAnalysisRequest = {
  goal: fixture.data.goal,
  workItems: fixture.data.items,
  constraints: fixture.data.constraints,
};
