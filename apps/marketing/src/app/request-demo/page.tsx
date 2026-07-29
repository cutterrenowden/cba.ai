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
        title="See ARCHITECT on a real planning question."
        description="Walk through hybrid capacity planning, review controls, and audit-ready reporting."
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
                  "We define the staffing and budget questions your team needs answered.",
                ],
                [
                  "Workflow walkthrough",
                  "We compare engineer, AI-agent, and hybrid plans with review controls visible.",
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
                  className="font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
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
