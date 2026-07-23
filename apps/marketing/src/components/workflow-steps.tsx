const steps = [
  {
    title: "Read context",
    body: "Jira activity, Slack signals, and task details ground the comparison.",
  },
  {
    title: "Compare routes",
    body: "AI-only, human-only, hybrid, defer, and no-action paths are evaluated side by side.",
  },
  {
    title: "Show the tradeoffs",
    body: "Expected cost, turnaround, quality risk, and confidence stay visible.",
  },
  {
    title: "Export the answer",
    body: "Reports carry the recommendation, assumptions, and tradeoffs in one crisp package.",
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
