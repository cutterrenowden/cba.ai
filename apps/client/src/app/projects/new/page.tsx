import { DecisionSupportBanner } from "@cba/ui";
import { createProjectAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function NewProjectPage() {
  const user = await requireUser();
  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Project intake</h1>
      <p className="mb-4 text-sm text-slate-600">
        MVP uses manual subtasks and a mock decomposition service. Analysis is
        decision support only.
      </p>
      <form action={createProjectAction} className="card grid gap-3">
        <div>
          <label htmlFor="title">Title</label>
          <input className="input" id="title" name="title" required />
        </div>
        <div>
          <label htmlFor="description">Description</label>
          <textarea className="input min-h-28" id="description" name="description" required />
        </div>
        <div>
          <label htmlFor="deadlineAt">Deadline</label>
          <input className="input" id="deadlineAt" name="deadlineAt" type="datetime-local" />
        </div>
        <div>
          <label htmlFor="businessValue">Business value (USD)</label>
          <input className="input" id="businessValue" name="businessValue" type="number" />
        </div>
        <div>
          <label htmlFor="subtasks">Subtasks (one per line)</label>
          <textarea
            className="input min-h-28"
            id="subtasks"
            name="subtasks"
            placeholder="Scope requirements&#10;Implement features&#10;Review and QA"
          />
        </div>
        <button className="btn" type="submit">
          Create project and run analysis
        </button>
      </form>
    </AppShell>
  );
}
