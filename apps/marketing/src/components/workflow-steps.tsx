const steps = [
  {
    title: "Import and confirm context",
    body: "Sync your backlog from Jira or paste it. Confirm team composition, rate bands, review capacity, and AI-usage policy once — every fact is versioned with provenance.",
  },
  {
    title: "Compute the ceiling",
    body: "The engine schedules the work against real capacity and finds the binding constraint — including how much AI-agent output your senior review hours can actually absorb.",
  },
  {
    title: "Compare staffing scenarios",
    body: "Engineer-heavy, AI-heavy, hybrid, and contractor mixes are ranked with optimistic / expected / pessimistic cost and duration. Plans that violate budget, deadline, or policy are shown with the exact reason.",
  },
  {
    title: "Defend the plan",
    body: "Recompute what-ifs instantly — no AI in the loop. Export a review-gated, audit-trailed brief with every assumption and its flip point.",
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
