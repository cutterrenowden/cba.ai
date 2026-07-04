const steps = [
  {
    title: "Enter task, project, or program details",
    body: "Describe the work, deadline pressure, business value, quality needs, and sensitivity — without protected personal characteristics.",
  },
  {
    title: "Review normalized assumptions",
    body: "Inspect wage, burden, supervision, AI usage, and review-cost assumptions. Values are visible, versioned, and editable by authorized users.",
  },
  {
    title: "Compare execution options",
    body: "Evaluate intern, employee, contractor, AI-only, hybrid workflows, defer, and do-not-perform side by side.",
  },
  {
    title: "Inspect economics and uncertainty",
    body: "Review expected cost, time, quality, risk, ROI, confidence, and sensitivity drivers — not a single hidden score.",
  },
  {
    title: "Route employment-affecting outputs through human review",
    body: "Staffing and assignment-adjacent recommendations require a human decision with a recorded rationale before action.",
  },
  {
    title: "Export auditable reports",
    body: "Export markdown or JSON reports that include assumptions, warnings, confidence, sensitivity, and review status.",
  },
];

export function WorkflowSteps() {
  return (
    <ol className="grid gap-4 md:grid-cols-2">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
            {index + 1}
          </div>
          <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
