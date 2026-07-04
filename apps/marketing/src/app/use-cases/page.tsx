import type { Metadata } from "next";
import { CtaBand } from "@/components/cta-band";
import { TrustBanner } from "@/components/trust-banner";
import { USE_CASES } from "@/lib/use-cases";

export const metadata: Metadata = {
  title: "Use cases",
};

export default function UseCasesPage() {
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-16 sm:py-20">
          <p className="eyebrow">Use cases</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950">
            Personas the product is designed to support
          </h1>
          <p className="prose-muted mt-4 max-w-3xl">
            Each persona gets transparent economics and review controls — not
            automated employment decisions.
          </p>
          <div className="mt-6 max-w-3xl">
            <TrustBanner />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page space-y-6">
          {USE_CASES.map((useCase) => (
            <article
              key={useCase.id}
              id={useCase.id}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                {useCase.persona}
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                {useCase.title}
              </h2>
              <p className="prose-muted mt-3 max-w-3xl">{useCase.summary}</p>
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    What they can do
                  </h3>
                  <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-slate-700">
                    {useCase.outcomes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Explicitly not for
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{useCase.notFor}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <CtaBand
        title="See an illustrative comparison"
        body="Run a sample analysis with placeholder assumptions, or request a demo of the authenticated platform."
      />
    </>
  );
}
