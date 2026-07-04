import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { TrustBanner } from "@/components/trust-banner";
import { WorkflowSteps } from "@/components/workflow-steps";

export const metadata: Metadata = {
  title: "Product",
};

export default function ProductPage() {
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-16 sm:py-20">
          <p className="eyebrow">Product</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950">
            Structured decision support for intern-vs-AI economics
          </h1>
          <p className="prose-muted mt-4 max-w-3xl">
            Organizations often compare hourly rates and miss supervision,
            training, ramp-up, review burden, AI rework, deadline pressure,
            security risk, strategic value, and uncertainty. This product makes
            those tradeoffs explicit and reviewable.
          </p>
          <div className="mt-6 max-w-3xl">
            <TrustBanner />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <h2 className="text-2xl font-semibold text-slate-950">
            End-to-end workflow
          </h2>
          <p className="prose-muted mt-2 max-w-2xl">
            The authenticated client platform follows this path. Employment-affecting
            outputs cannot skip human review before final export.
          </p>
          <div className="mt-8">
            <WorkflowSteps />
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">
              What the product analyzes
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>
                <strong>Task-level analysis</strong> — one deliverable, multiple
                execution options.
              </li>
              <li>
                <strong>Project-level analysis</strong> — decomposition and
                staffing mix tradeoffs.
              </li>
              <li>
                <strong>Internship program analysis</strong> — department program
                economics over a fixed period.
              </li>
              <li>
                <strong>What-if and sensitivity</strong> — which assumptions move
                the ranking.
              </li>
              <li>
                <strong>Outcome logging</strong> — compare predictions with
                actuals for later calibration.
              </li>
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">
              What every recommendation surfaces
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>Ranked options with cost component breakdowns</li>
              <li>Expected time, quality, risk, ROI, and confidence</li>
              <li>Visible assumptions and sensitivity drivers</li>
              <li>Compliance and operational warnings</li>
              <li>Human-review status and audit trail</li>
              <li>Machine-readable JSON summary for exports</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page rounded-3xl border border-slate-200 bg-slate-50 p-8">
          <h2 className="text-2xl font-semibold text-slate-950">
            Deterministic math, advisory language
          </h2>
          <p className="prose-muted mt-3 max-w-3xl">
            Cost totals, ROI, and rankings are computed by deterministic services.
            Language models, when used in the client platform, only produce
            structured proposals and explanations. Retrieved documents cannot
            override safety or policy rules.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/sample-analysis"
              className="inline-flex rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Try sample analysis
            </Link>
            <Link
              href="/safety"
              className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900"
            >
              Safety boundaries
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
