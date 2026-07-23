import type { Metadata } from "next";
import {
  ButtonLink,
  CtaSection,
  PageHeader,
  Section,
} from "@/components/marketing";
import { WorkflowSteps } from "@/components/workflow-steps";
import { USE_CASES } from "@/lib/use-cases";

export const metadata: Metadata = {
  title: "Product",
};

export default function ProductPage() {
  return (
    <>
      <PageHeader
        eyebrow="Product"
        title="Decide how work should get done."
        description="ARCHITECT compares AI, human, and hybrid routes using the work context your team already creates."
      />

      <Section>
        <div className="grid gap-stack-lg lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="eyebrow">How it works</span>
            <h2 className="mt-2 font-display text-headline-lg text-on-surface">
              From signal to recommendation.
            </h2>
            <p className="prose-muted mt-3 max-w-xl">
              The product turns real work activity into a reviewable route
              recommendation.
            </p>
          </div>
          <WorkflowSteps />
        </div>
      </Section>

      <Section borderTop>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Who uses it</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            One model, different questions.
          </h2>
        </div>
        <div className="grid gap-gutter md:grid-cols-2 lg:grid-cols-5">
          {USE_CASES.map((useCase) => (
            <div
              key={useCase.id}
              className="border-t border-outline-variant pt-stack-md"
            >
              <h3 className="font-sans text-label-caps uppercase tracking-widest text-on-surface">
                {useCase.persona}
              </h3>
              <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                {useCase.value}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section borderTop>
        <div className="flex flex-col justify-between gap-stack-md border border-outline-variant p-stack-md md:flex-row md:items-center">
          <div>
            <span className="eyebrow">Decision support</span>
            <h2 className="mt-2 font-display text-headline-md text-on-surface">
              Deterministic math. Advisory recommendations.
            </h2>
            <p className="prose-muted mt-3 max-w-3xl">
              Cost totals, rankings, and sensitivity checks come from explicit
              assumptions. Language models can help structure explanations, but
              policy gates and human review still control action.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-stack-md">
            <ButtonLink href="/sample-analysis">Try sample analysis</ButtonLink>
            <ButtonLink href="/safety" variant="secondary">
              Safety boundaries
            </ButtonLink>
          </div>
        </div>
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
