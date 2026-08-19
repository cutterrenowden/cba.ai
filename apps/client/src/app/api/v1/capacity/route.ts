import { getCapacityReport } from "@cba/api";

import { ok, requireSession, toErrorResponse, withApi } from "../_lib/handler";

/** Nobody's review rotation is 10,000 hours a week; anything past it is junk. */
const MAX_REVIEW_HOURS_PER_WEEK = 10_000;

/**
 * GET /api/v1/capacity - utilization, bottlenecks, and intern planning over
 * the organization's resource profiles. Role-level aggregates only; always
 * requiresHumanReview. Auth: viewRecommendations.
 *
 * `?reviewHoursPerWeek=` reports against a declared review capacity other
 * than the workspace profiles' own — the figure a specific analysis version
 * was evaluated at. The board passes it when it is projecting that version,
 * so its reviewer figures match the schedule on the analysis page instead of
 * measuring the plan against a budget the version had already overridden.
 * Read-only what-if over the caller's own workspace.
 */
export const GET = withApi(async (request: Request) => {
  const session = await requireSession();
  if ("response" in session) return session.response;
  const raw = new URL(request.url).searchParams.get("reviewHoursPerWeek");
  const parsed = raw === null ? undefined : Number(raw);
  const reviewHoursPerWeekAvailable =
    parsed !== undefined &&
    Number.isFinite(parsed) &&
    parsed >= 0 &&
    parsed <= MAX_REVIEW_HOURS_PER_WEEK
      ? parsed
      : undefined;
  try {
    return ok(await getCapacityReport(session.user, { reviewHoursPerWeekAvailable }));
  } catch (err) {
    return toErrorResponse(err);
  }
});
