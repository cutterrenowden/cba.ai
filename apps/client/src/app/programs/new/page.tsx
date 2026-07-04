import { DecisionSupportBanner } from "@cba/ui";
import { createProgramAction } from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function NewProgramPage() {
  const user = await requireUser();
  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Internship program intake</h1>
      <p className="mb-4 text-sm text-slate-600">
        Program economics only. This is not candidate selection, ranking, or
        hiring automation.
      </p>
      <form action={createProgramAction} className="card grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="title">Program title</label>
          <input className="input" id="title" name="title" defaultValue="Summer internship program" />
        </div>
        <div>
          <label htmlFor="durationWeeks">Duration (weeks)</label>
          <input className="input" id="durationWeeks" name="durationWeeks" type="number" defaultValue="10" />
        </div>
        <div>
          <label htmlFor="internCount">Intern count</label>
          <input className="input" id="internCount" name="internCount" type="number" defaultValue="4" />
        </div>
        <div>
          <label htmlFor="hoursPerWeek">Hours per week</label>
          <input className="input" id="hoursPerWeek" name="hoursPerWeek" type="number" defaultValue="20" />
        </div>
        <div>
          <label htmlFor="supervisionCapacityHoursPerWeek">Supervision capacity (hours/week)</label>
          <input
            className="input"
            id="supervisionCapacityHoursPerWeek"
            name="supervisionCapacityHoursPerWeek"
            type="number"
            defaultValue="8"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="workCategories">Expected work categories</label>
          <input
            className="input"
            id="workCategories"
            name="workCategories"
            defaultValue="software, research, documentation"
          />
        </div>
        <div>
          <label htmlFor="businessValue">Completed task value (USD)</label>
          <input className="input" id="businessValue" name="businessValue" type="number" defaultValue="55000" />
        </div>
        <div>
          <label htmlFor="learningValueOffset">Learning value offset</label>
          <input className="input" id="learningValueOffset" name="learningValueOffset" type="number" defaultValue="5000" />
        </div>
        <div>
          <label htmlFor="talentPipelineOffset">Talent pipeline offset</label>
          <input className="input" id="talentPipelineOffset" name="talentPipelineOffset" type="number" defaultValue="8000" />
        </div>
        <div className="md:col-span-2">
          <button className="btn" type="submit">
            Analyze program economics
          </button>
        </div>
      </form>
    </AppShell>
  );
}
