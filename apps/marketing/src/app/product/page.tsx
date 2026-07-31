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
        title="Decide what ships, who builds it, and what it costs."
        description="ARCHITECT ranks staffing scenarios — engineers, AI agents, contractors — against your backlog, review capacity, budget, and policies."
      />

      <Section>
        <div className="grid gap-stack-lg lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="eyebrow">How it works</span>
            <h2 className="mt-2 font-display text-headline-lg text-on-surface">
              From backlog to defensible plan.
            </h2>
            <p className="prose-muted mt-3 max-w-xl">
              The product turns your backlog and confirmed company context
              into ranked staffing scenarios a reviewer can approve, reject,
              or override — with every number traceable.
            </p>
          </div>
          <WorkflowSteps />
        </div>
      </Section>

      <Section borderTop>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Who uses it</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            One engine, different questions.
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
            <span className="eyebrow">Why the numbers hold up</span>
            <h2 className="mt-2 font-display text-headline-md text-on-surface">
              Deterministic math. Auditable recommendations.
            </h2>
            <p className="prose-muted mt-3 max-w-3xl">
              Cost ranges, rankings, policy gates, and sensitivity flip
              points come from explicit assumptions you can inspect. Language
              models structure the inputs; the deterministic engine computes
              every number.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-stack-md">
            <ButtonLink href="/sample-analysis">Try sample analysis</ButtonLink>
            <ButtonLink href="/methodology" variant="secondary">
              How every number is priced
            </ButtonLink>
          </div>
        </div>
      </Section>

      <CtaSection
        eyebrow="NEXT STEP"
        title="See hybrid capacity planning on your own backlog."
        primaryLabel="Request demo"
        primaryHref="/request-demo"
        secondaryLabel="Try sample analysis"
        secondaryHref="/sample-analysis"
      />
    </>
  );
}
