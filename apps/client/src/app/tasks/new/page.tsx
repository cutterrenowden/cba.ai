import { DecisionSupportBanner, WarningList } from "@cba/ui";
import { createTaskAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Task intake</h1>
      {params.error ? <WarningList warnings={[params.error]} /> : null}
      <form action={createTaskAction} className="card grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="title">Title</label>
          <input className="input" id="title" name="title" required />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="description">Description</label>
          <textarea
            className="input min-h-28"
            id="description"
            name="description"
            required
          />
        </div>
        <div>
          <label htmlFor="taskType">Task type</label>
          <input
            className="input"
            id="taskType"
            name="taskType"
            defaultValue="software_engineering"
          />
        </div>
        <div>
          <label htmlFor="businessValue">Business value (USD)</label>
          <input
            className="input"
            id="businessValue"
            name="businessValue"
            type="number"
            step="0.01"
          />
        </div>
        <div>
          <label htmlFor="deadlineAt">Deadline</label>
          <input className="input" id="deadlineAt" name="deadlineAt" type="datetime-local" />
        </div>
        <div>
          <label htmlFor="qualityThreshold">Quality threshold (0-1)</label>
          <input
            className="input"
            id="qualityThreshold"
            name="qualityThreshold"
            type="number"
            step="0.01"
            min="0"
            max="1"
            defaultValue="0.8"
          />
        </div>
        <div>
          <label htmlFor="regulatorySensitivity">Regulatory sensitivity</label>
          <select className="input" id="regulatorySensitivity" name="regulatorySensitivity" defaultValue="low">
            <option value="none">none</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </div>
        <div>
          <label htmlFor="securitySensitivity">Security sensitivity</label>
          <select className="input" id="securitySensitivity" name="securitySensitivity" defaultValue="medium">
            <option value="none">none</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </div>
        <div>
          <label htmlFor="expectedUsers">Expected users</label>
          <input className="input" id="expectedUsers" name="expectedUsers" />
        </div>
        <div>
          <label htmlFor="dependencies">Dependencies</label>
          <input className="input" id="dependencies" name="dependencies" />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="reviewRequirements">Review requirements</label>
          <input className="input" id="reviewRequirements" name="reviewRequirements" />
        </div>
        <div className="md:col-span-2">
          <button className="btn" type="submit">
            Create task and run analysis
          </button>
        </div>
      </form>
    </AppShell>
  );
}
