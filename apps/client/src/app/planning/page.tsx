import { redirect } from "next/navigation";

/**
 * The old "Planning hub" duplicated the dashboard's job. The dashboard is
 * now the single product homepage (hero, workflow, checklist, recent
 * analyses); pricing freshness lives there, and the admin usage stats live
 * on /planning/usage (linked from Settings).
 *
 * Deliberately does NO I/O — no session read, no data fetch — so the only
 * cost of this route is emitting the redirect. Any wait a visitor sees at
 * /planning is the dev server compiling the route on first request (see
 * loading.tsx); a production build serves the redirect immediately.
 */
export default function PlanningHubPage() {
  redirect("/dashboard");
}
