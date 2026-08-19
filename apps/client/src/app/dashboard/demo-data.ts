import {
  type CreateAnalysisRequest,
  type WorkItemInput,
} from "@cba/contracts";
// Static JSON imports (not `loadFixture`): the fixtures must be inlined into
// the server bundle, because the production standalone/Docker image does not
// ship packages/contracts/fixtures/ and a runtime fs read 500s the dashboard.
import demoBacklogJson from "@cba/contracts/fixtures/demo-backlog.json";
import demoDeadlineBacklogJson from "@cba/contracts/fixtures/demo-deadline-backlog.json";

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

const fixture = demoBacklogJson as unknown as DemoBacklogFixture;

export const DEMO_ANALYSIS_REQUEST: CreateAnalysisRequest = {
  goal: fixture.data.goal,
  workItems: fixture.data.items,
  constraints: fixture.data.constraints,
};

/**
 * Second demo analysis (audit BL-37): the portal-rebuild program under a
 * 16-week deadline, sliced into 24 sprint-sized tickets. Here the
 * constraint bites: the full-scope AI-heavy plan stretches past the
 * deadline on the 3.2 review-h/wk rotation and is REJECTED, hybrid and
 * engineer-led mixes fit, and expected durations differ by >25% across
 * mixes — decision-relevant timeline drama, engine-computed live from
 * demo content. Loaded after the flagship so it is the analysis a manager
 * lands on first.
 */
const deadlineFixture = demoDeadlineBacklogJson as unknown as DemoBacklogFixture;

export const DEMO_DEADLINE_ANALYSIS_REQUEST: CreateAnalysisRequest = {
  goal: deadlineFixture.data.goal,
  workItems: deadlineFixture.data.items,
  constraints: deadlineFixture.data.constraints,
};
