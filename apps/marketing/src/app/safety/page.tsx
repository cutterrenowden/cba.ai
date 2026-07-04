import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { TrustBanner } from "@/components/trust-banner";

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
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-16 sm:py-20">
          <p className="eyebrow">Safety & compliance positioning</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950">
            Clear boundaries build trust
          </h1>
          <p className="prose-muted mt-4 max-w-3xl">
            We state limitations in plain English so buyers, reviewers, and
            operators know what the product is — and is not — for.
          </p>
          <div className="mt-6 max-w-3xl">
            <TrustBanner />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-4 md:grid-cols-2">
          {principles.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-950">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">
              How the product reinforces these boundaries
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>Assumptions, confidence, warnings, and review status are visible.</li>
              <li>Deterministic services recompute all math.</li>
              <li>Material events are audit logged.</li>
              <li>Final report export can be blocked until required review is complete.</li>
              <li>Misuse patterns such as candidate ranking requests are refused.</li>
            </ul>
          </div>
          <div className="rounded-3xl bg-slate-50 p-6">
            <h2 className="text-lg font-semibold text-slate-950">
              What this page is not
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              This is product positioning, not a legal opinion, compliance
              certification, or guarantee of outcomes. Your counsel should review
              intended use, jurisdiction, retention, and vendor risk before
              deployment.
            </p>
            <Link
              href="/request-demo"
              className="mt-5 inline-flex text-sm font-semibold text-brand-700"
            >
              Talk with us about a pilot →
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
