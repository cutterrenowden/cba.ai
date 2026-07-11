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
          className="border border-outline-variant bg-black p-5"
        >
          <div className="mb-3 inline-flex h-8 w-8 items-center justify-center border border-gold font-sans text-sm font-semibold text-gold">
            {index + 1}
          </div>
          <h3 className="font-display text-headline-md text-white">
            {step.title}
          </h3>
          <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
            {step.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
