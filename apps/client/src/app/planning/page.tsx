import { redirect } from "next/navigation";

/**
 * The old "Planning hub" duplicated the dashboard's job. The dashboard is
 * now the single product homepage (hero, workflow, checklist, recent
 * analyses); pricing freshness lives there, and the admin usage stats live
 * on /planning/usage (linked from Settings).
 */
export default function PlanningHubPage() {
  redirect("/dashboard");
}
