import type { Metadata } from "next";
import {
  ButtonLink,
  Card,
  CtaSection,
  PageHeader,
  Section,
} from "@/components/marketing";
import { WorkflowSteps } from "@/components/workflow-steps";

export const metadata: Metadata = {
  title: "Product",
};

export default function ProductPage() {
  return (
    <>
      <PageHeader
        eyebrow="Product"
        title="Structured decision support for intern-vs-AI economics"
        description="Organizations often compare hourly rates and miss supervision, training, ramp-up, review burden, AI rework, deadline pressure, security risk, strategic value, and uncertainty. This product makes those tradeoffs explicit and reviewable."
        showTrustBanner
      />

      <Section>
        <h2 className="font-display text-headline-lg text-white">
          End-to-end workflow
        </h2>
        <p className="prose-muted mt-2 max-w-2xl">
          The authenticated client platform follows this path.
          Employment-affecting outputs cannot skip human review before final
          export.
        </p>
        <div className="mt-8">
          <WorkflowSteps />
        </div>
      </Section>

      <Section borderTop>
        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <h2 className="font-display text-headline-md text-white">
              What the product analyzes
            </h2>
            <ul className="mt-4 space-y-3 font-sans text-body-sm text-on-surface-variant">
              <li>
                <strong className="text-white">Task-level analysis</strong> —
                one deliverable, multiple execution options.
              </li>
              <li>
                <strong className="text-white">Project-level analysis</strong> —
                decomposition and staffing mix tradeoffs.
              </li>
              <li>
                <strong className="text-white">
                  Internship program analysis
                </strong>{" "}
                — department program economics over a fixed period.
              </li>
              <li>
                <strong className="text-white">What-if and sensitivity</strong>{" "}
                — which assumptions move the ranking.
              </li>
              <li>
                <strong className="text-white">Outcome logging</strong> —
                compare predictions with actuals for later calibration.
              </li>
            </ul>
          </Card>
          <Card>
            <h2 className="font-display text-headline-md text-white">
              What every recommendation surfaces
            </h2>
            <ul className="mt-4 space-y-3 font-sans text-body-sm text-on-surface-variant">
              <li>Ranked options with cost component breakdowns</li>
              <li>Expected time, quality, risk, ROI, and confidence</li>
              <li>Visible assumptions and sensitivity drivers</li>
              <li>Compliance and operational warnings</li>
              <li>Human-review status and audit trail</li>
              <li>Machine-readable JSON summary for exports</li>
            </ul>
          </Card>
        </div>
      </Section>

      <Section borderTop>
        <Card>
          <h2 className="font-display text-headline-lg text-white">
            Deterministic math, advisory language
          </h2>
          <p className="prose-muted mt-3 max-w-3xl">
            Cost totals, ROI, and rankings are computed by deterministic
            services. Language models, when used in the client platform, only
            produce structured proposals and explanations. Retrieved documents
            cannot override safety or policy rules.
          </p>
          <div className="mt-6 flex flex-wrap gap-stack-md">
            <ButtonLink href="/sample-analysis">Try sample analysis</ButtonLink>
            <ButtonLink href="/safety" variant="secondary">
              Safety boundaries
            </ButtonLink>
          </div>
        </Card>
      </Section>

      <CtaSection
        eyebrow="NEXT STEP"
        title="See how structured decision support works."
        primaryLabel="Request demo"
        primaryHref="/request-demo"
        secondaryLabel="Try sample analysis"
        secondaryHref="/sample-analysis"
      />
    </>
  );
}
