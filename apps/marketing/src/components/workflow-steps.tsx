const steps = [
  {
    title: "Import the backlog",
    body: "Sync Jira read-only or paste a backlog; issues become normalized work items with dependencies, priorities, and security flags.",
  },
  {
    title: "Confirm the context",
    body: "Task profiles — AI suitability, review intensity, skills — are drafted for your review; rates, capacity, and AI-usage policy enter the math only after you confirm them.",
  },
  {
    title: "Rank the scenarios",
    body: "The deterministic engine prices staffing mixes at optimistic, expected, and pessimistic levels, applies policy gates, and names each plan's binding constraint.",
  },
  {
    title: "Review and export",
    body: "A reviewer approves, rejects, or overrides with recorded reasons; the exported brief carries assumptions, rejections, and the audit trail.",
  },
];

export function WorkflowSteps() {
  return (
    <ol className="divide-y divide-outline-variant border-y border-outline-variant">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="grid gap-4 py-stack-md md:grid-cols-[80px_minmax(0,1fr)]"
        >
          <div className="font-display text-headline-md text-gold">
            0{index + 1}
          </div>
          <div>
            <h3 className="font-display text-headline-md text-on-surface">
              {step.title}
            </h3>
            <p className="mt-1 font-sans text-body-sm leading-relaxed text-on-surface-variant">
              {step.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
