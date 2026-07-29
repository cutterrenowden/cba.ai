import type { Metadata } from "next";
import Link from "next/link";
import { CtaSection, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Trust Controls",
};

const principles = [
  {
    title: "Confirmed inputs",
    body: "ARCHITECT works from your backlog and company context — rates, capacity, policies — confirmed by you before anything enters the math.",
  },
  {
    title: "Deterministic decisions",
    body: "Language models draft structure and profiles; every cost, schedule, ranking, and policy decision is recomputed deterministically.",
  },
  {
    title: "Visible assumptions",
    body: "Every scenario shows optimistic, expected, and pessimistic ranges, the assumptions behind them, and the flip points where the recommendation changes.",
  },
  {
    title: "Policy gates",
    body: "AI-usage, security-sensitivity, and capacity rules reject plans with structured reasons — rejected plans stay visible, never silently dropped.",
  },
  {
    title: "Review-gated export",
    body: "Plans leave the product only after a reviewer approves, rejects, or overrides them, with the decision and rationale recorded.",
  },
  {
    title: "Append-only audit",
    body: "Material events — imports, recomputes, reviews, exports — are audit logged with human attribution and viewable rationale.",
  },
];

export default function SafetyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Trust controls"
        title="Control the inputs. Trust the output."
        description="ARCHITECT turns your backlog and confirmed context into plans your team can inspect, challenge, and stand behind."
      />

      <Section>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Principles</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            Built for plans that get challenged.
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
              <li>Deterministic services recompute all math; no number comes from a language model.</li>
              <li>Prompts sent to models are redacted to an allowlist, with included data categories recorded.</li>
              <li>Material events are audit logged, append-only, per tenant.</li>
              <li>Exports carry the full decision brief: assumptions, rejections, and attribution.</li>
            </ul>
          </div>
          <div className="border border-outline-variant p-stack-md">
            <h2 className="font-display text-headline-md text-on-surface">
              Ready for a pilot?
            </h2>
            <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
              Walk through a planning cycle — import, scenarios, review, and
              export — with your team.
            </p>
            <Link
              href="/request-demo"
              className="mt-5 inline-flex font-sans text-body-sm font-semibold text-gold hover:text-on-surface"
            >
              Talk with us about a pilot -&gt;
            </Link>
          </div>
        </div>
      </Section>

      <CtaSection
        eyebrow="PILOT"
        title="Evaluate the platform on a real planning cycle."
        primaryLabel="Request demo"
        primaryHref="/request-demo"
      />
    </>
  );
}
