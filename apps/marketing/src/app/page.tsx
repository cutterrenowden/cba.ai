import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { TrustBanner } from "@/components/trust-banner";
import { WorkflowSteps } from "@/components/workflow-steps";
import { USE_CASES } from "@/lib/use-cases";

const options = [
  "AI-only",
  "Intern-only",
  "Employee-only",
  "Contractor-only",
  "Hybrid intern + AI",
  "Hybrid employee + AI",
  "Hybrid contractor + AI",
  "Defer",
  "Do not perform",
];

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <p className="eyebrow">Decision support for staffing economics</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Compare intern, employee, contractor, AI, and hybrid options —
              with assumptions and human review in plain sight.
            </h1>
            <p className="prose-muted mt-5 max-w-2xl">
              CBA Decision Support helps teams evaluate whether work should be
              done by an intern, employee, contractor, AI system, hybrid
              workflow, deferred, or not performed at all. It is advisory
              software for task, project, and internship-program economics — not
              an automated hiring platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/request-demo"
                className="inline-flex rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Request demo
              </Link>
              <Link
                href="/sample-analysis"
                className="inline-flex rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                Try sample analysis
              </Link>
            </div>
            <div className="mt-8">
              <TrustBanner />
            </div>
          </div>

          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Options the system can compare
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {options.map((option) => (
                <li
                  key={option}
                  className="rounded-xl bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
                >
                  {option}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-slate-600">
              Every recommendation can include cost, time, quality, risk, ROI,
              confidence, sensitivity drivers, warnings, and review status.
            </p>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              A structured workflow, not a black-box score
            </h2>
            <p className="prose-muted mt-3">
              The authenticated product walks teams from intake through
              auditable export. Uncertainty and review requirements stay
              visible.
            </p>
          </div>
          <div className="mt-10">
            <WorkflowSteps />
          </div>
          <div className="mt-8">
            <Link href="/product" className="text-sm font-semibold text-brand-700">
              Read the full product overview →
            </Link>
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="eyebrow">Who it helps</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Built for operators who need transparent tradeoffs
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {USE_CASES.map((useCase) => (
              <article
                key={useCase.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                  {useCase.persona}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  {useCase.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{useCase.summary}</p>
              </article>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/use-cases" className="text-sm font-semibold text-brand-700">
              Explore use cases →
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Safety positioning</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Trust through clear boundaries
            </h2>
            <p className="prose-muted mt-3">
              The product is designed to support decisions, not replace human
              accountability for employment-affecting outcomes.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              <li>Decision support only — not automated hiring.</li>
              <li>Does not select, reject, or rank candidates.</li>
              <li>Protected characteristics and proxies are prohibited.</li>
              <li>Human review required for employment-affecting outputs.</li>
              <li>Legal review required before deployment.</li>
            </ul>
            <Link
              href="/safety"
              className="mt-6 inline-flex text-sm font-semibold text-brand-700"
            >
              Read safety details →
            </Link>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">
              What we do not claim
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li>We do not automate hiring or compensation decisions.</li>
              <li>We do not guarantee cost savings or legal compliance.</li>
              <li>We do not hide uncertainty behind a single score.</li>
              <li>
                Sample analysis on this site is illustrative only and uses
                placeholder assumptions.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
