import type { Metadata } from "next";
import { Card, CtaSection, PageHeader, Section } from "@/components/marketing";
import { USE_CASES } from "@/lib/use-cases";

export const metadata: Metadata = {
  title: "Use cases",
};

export default function UseCasesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Use cases"
        title="Personas the product is designed to support"
        description="Each persona gets transparent economics and review controls — not automated employment decisions."
        showTrustBanner
      />

      <Section>
        <div className="space-y-6">
          {USE_CASES.map((useCase) => (
            <Card key={useCase.id} id={useCase.id} className="sm:p-8">
              <p className="eyebrow">{useCase.persona}</p>
              <h2 className="mt-2 font-display text-headline-lg text-white">
                {useCase.title}
              </h2>
              <p className="prose-muted mt-3 max-w-3xl">{useCase.summary}</p>
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="font-sans text-body-sm font-semibold text-white">
                    What they can do
                  </h3>
                  <ul className="mt-2 list-disc space-y-2 pl-5 font-sans text-body-sm text-on-surface-variant">
                    {useCase.outcomes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-outline-variant p-4">
                  <h3 className="font-sans text-body-sm font-semibold text-white">
                    Explicitly not for
                  </h3>
                  <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                    {useCase.notFor}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <CtaSection
        eyebrow="EXPLORE"
        title="See an illustrative comparison."
        primaryLabel="Try sample analysis"
        primaryHref="/sample-analysis"
        secondaryLabel="Request demo"
        secondaryHref="/request-demo"
      />
    </>
  );
}
