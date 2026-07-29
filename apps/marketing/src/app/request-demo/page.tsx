import type { Metadata } from "next";
import Link from "next/link";
import { DemoRequestForm } from "@/components/demo-request-form";
import { Card, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Request demo",
};

export default function RequestDemoPage() {
  return (
    <>
      <PageHeader
        eyebrow="Request demo"
        title="See ARCHITECT on your own planning question."
        description="Walk through backlog import, ranked staffing scenarios, review controls, and audit-ready reporting."
      />

      <Section>
        <div className="grid gap-stack-lg lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
          <DemoRequestForm />
          <Card className="h-fit">
            <span className="eyebrow">What happens next</span>
            <ol className="mt-stack-md space-y-stack-md">
              {[
                [
                  "Context review",
                  "We define the planning question your team needs answered — deadline, budget, capacity, or all three.",
                ],
                [
                  "Workflow walkthrough",
                  "We rank staffing scenarios on a realistic backlog with policy gates and review controls visible.",
                ],
                [
                  "Pilot fit",
                  "We discuss integrations, boundaries, and deployment requirements.",
                ],
              ].map(([title, body], index) => (
                <li key={title} className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-gold font-sans text-body-sm font-semibold text-gold">
                    {index + 1}
                  </div>
                  <div>
                    <h2 className="font-display text-headline-md text-on-surface">
                      {title}
                    </h2>
                    <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-stack-md border-t border-outline-variant pt-stack-md">
              <p className="font-sans text-body-sm text-on-surface-variant">
                Prefer a self-serve preview first?{" "}
                <Link
                  href="/sample-analysis"
                  className="font-semibold text-gold hover:text-on-surface"
                >
                  Try the sample analysis
                </Link>
                .
              </p>
            </div>
          </Card>
        </div>
      </Section>
    </>
  );
}
