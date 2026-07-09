import type { Metadata } from "next";
import Link from "next/link";
import { DemoRequestForm } from "@/components/demo-request-form";
import { PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Request demo",
};

export default function RequestDemoPage() {
  return (
    <>
      <PageHeader
        eyebrow="Request demo"
        title="See the authenticated decision-support platform"
        description="We will walk through task and program analysis, assumption governance, human review, audit logs, and report export — with the product boundaries intact."
        showTrustBanner
      />

      <Section>
        <div className="mx-auto max-w-xl">
          <p className="mb-6 font-sans text-body-sm text-on-surface-variant">
            Prefer a self-serve preview first?{" "}
            <Link
              href="/sample-analysis"
              className="font-semibold text-gold hover:text-white"
            >
              Try the sample analysis
            </Link>
            .
          </p>
          <DemoRequestForm />
        </div>
      </Section>
    </>
  );
}
