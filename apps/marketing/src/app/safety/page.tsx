import type { Metadata } from "next";
import Link from "next/link";
import { CtaSection, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Safety & Compliance",
};

const principles = [
  {
    title: "Decision support only",
    body: "ARCHITECT advises on how work could be routed. It does not make final staffing, hiring, or employment decisions.",
  },
  {
    title: "Not an automated hiring system",
    body: "It must not be configured or marketed as software that automatically hires, screens, rejects, or places people.",
  },
  {
    title: "No candidate selection, rejection, or ranking",
    body: "The product does not choose people, reject applicants, or rank candidates for employment.",
  },
  {
    title: "Protected characteristics and proxies are prohibited",
    body: "Race, religion, sex, disability, age, and similar traits — and proxies for them — are out of scope and blocked where detected.",
  },
  {
    title: "Human review for employment-affecting outputs",
    body: "Recommendations that could affect staffing, assignments, internship placement, or related decisions require a human reviewer and recorded rationale.",
  },
  {
    title: "Legal review before deployment",
    body: "Requirements vary by jurisdiction and use case. Organizations should obtain legal review before production use.",
  },
];

export default function SafetyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Safety & compliance"
        title="Clear boundaries for work-routing advice."
        description="ARCHITECT compares routes. People make employment-affecting decisions."
      />

      <Section>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Principles</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            What the product will not do.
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
              How the product reinforces this.
            </h2>
            <ul className="mt-4 space-y-3 font-sans text-body-sm leading-relaxed text-on-surface-variant">
              <li>
                Assumptions, confidence, warnings, and review status stay
                visible.
              </li>
              <li>Deterministic services recompute all math.</li>
              <li>Material events are audit logged.</li>
              <li>
                Reports can be blocked until required review is complete.
              </li>
              <li>
                Candidate ranking and similar misuse patterns are refused.
              </li>
            </ul>
          </div>
          <div className="border border-outline-variant p-stack-md">
            <h2 className="font-display text-headline-md text-on-surface">
              Ready for a pilot?
            </h2>
            <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
              Walk through review controls, audit logs, and report export with
              your team.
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
        title="Evaluate the platform with your review controls in place."
        primaryLabel="Request demo"
        primaryHref="/request-demo"
      />
    </>
  );
}
