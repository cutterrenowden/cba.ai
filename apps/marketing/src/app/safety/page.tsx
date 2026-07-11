import type { Metadata } from "next";
import Link from "next/link";
import { Card, CtaSection, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Safety",
};

const principles = [
  {
    title: "Decision support only",
    body: "The system advises on task, project, and program economics. It does not make final employment decisions.",
  },
  {
    title: "Not an automated hiring system",
    body: "It must not be configured or marketed as software that automatically hires, screens, or places people.",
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
    body: "Requirements vary by jurisdiction and use case. Organizations must obtain legal review before production use. This site is not legal advice.",
  },
];

export default function SafetyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Safety & compliance"
        title="Clear boundaries build trust"
        description="We state limitations in plain English so buyers, reviewers, and operators know what the product is — and is not — for."
        showTrustBanner
      />

      <Section>
        <div className="grid gap-4 md:grid-cols-2">
          {principles.map((item) => (
            <Card key={item.title}>
              <h2 className="font-display text-headline-md text-white">
                {item.title}
              </h2>
              <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                {item.body}
              </p>
            </Card>
          ))}
        </div>
      </Section>

      <Section borderTop>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-headline-lg text-white">
              How the product reinforces these boundaries
            </h2>
            <ul className="mt-4 space-y-3 font-sans text-body-sm text-on-surface-variant">
              <li>
                Assumptions, confidence, warnings, and review status are
                visible.
              </li>
              <li>Deterministic services recompute all math.</li>
              <li>Material events are audit logged.</li>
              <li>
                Final report export can be blocked until required review is
                complete.
              </li>
              <li>
                Misuse patterns such as candidate ranking requests are refused.
              </li>
            </ul>
          </div>
          <Card>
            <h2 className="font-display text-headline-md text-white">
              What this page is not
            </h2>
            <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
              This is product positioning, not a legal opinion, compliance
              certification, or guarantee of outcomes. Your counsel should
              review intended use, jurisdiction, retention, and vendor risk
              before deployment.
            </p>
            <Link
              href="/request-demo"
              className="mt-5 inline-flex font-sans text-body-sm font-semibold text-gold hover:text-white"
            >
              Talk with us about a pilot →
            </Link>
          </Card>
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
