import type { Metadata } from "next";
import Link from "next/link";
import { CtaSection, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Trust Controls",
};

const principles = [
  {
    title: "Clear inputs",
    body: "ARCHITECT works from backlog items, team context, pricing, and delivery constraints.",
  },
  {
    title: "Visible assumptions",
    body: "Every comparison shows the cost, timing, confidence, and assumptions behind it.",
  },
  {
    title: "Traceable outputs",
    body: "Reports connect each recommendation to source context and calculated tradeoffs.",
  },
  {
    title: "Scoped data",
    body: "The product plans at the role level, never ranks named individuals, and keeps planning signals separate from personal traits and unrelated HR data.",
  },
  {
    title: "Accountable workflow",
    body: "Teams can record rationale, inspect audit history, and export the answer they stand behind.",
  },
  {
    title: "Controlled rollout",
    body: "Pilot teams start with defined workflows, known integrations, and clear success measures.",
  },
];

export default function SafetyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Trust controls"
        title="Control the inputs. Trust the output."
        description="ARCHITECT turns real work context into recommendations your team can inspect, compare, and use."
      />

      <Section>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Principles</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            Built for plans you can sign.
          </h2>
        </div>
        <div className="grid gap-x-stack-lg border-y border-outline-variant md:grid-cols-2">
          {principles.map((item) => (
            <div
              key={item.title}
              className="border-t border-outline-variant py-5 first:border-t-0 md:even:border-l md:even:pl-stack-lg md:[&:nth-child(2)]:border-t-0"
            >
              <h3 className="font-display text-headline-md text-on-surface">
                {item.title}
              </h3>
              <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section borderTop>
        <div className="grid gap-stack-lg lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-headline-lg text-on-surface">
              How the product earns confidence.
            </h2>
            <ul className="mt-4 space-y-3 font-sans text-body-sm leading-relaxed text-on-surface-variant">
              <li>Assumptions, confidence, and warnings stay visible.</li>
              <li>Deterministic services recompute all math.</li>
              <li>Material events are audit logged.</li>
              <li>Reports carry source context and calculated tradeoffs.</li>
              <li>Rollouts start with crisp scope and success metrics.</li>
            </ul>
          </div>
          <div className="border border-outline-variant p-stack-md">
            <h2 className="font-display text-headline-md text-on-surface">
              Ready for a pilot?
            </h2>
            <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
              Walk through planning questions, audit logs, and report export
              with your team.
            </p>
            <Link
              href="/request-demo"
              className="mt-5 inline-flex font-sans text-body-sm font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
            >
              Talk with us about a pilot -&gt;
            </Link>
          </div>
        </div>
      </Section>

      <CtaSection
        eyebrow="PILOT"
        title="Evaluate the platform on a real workflow."
        primaryLabel="Request demo"
        primaryHref="/request-demo"
      />
    </>
  );
}
