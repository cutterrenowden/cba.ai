import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/marketing";
import { SampleCalculator } from "@/components/sample-calculator";

export const metadata: Metadata = {
  title: "Sample analysis",
};

export default function SampleAnalysisPage() {
  return (
    <>
      <PageHeader
        eyebrow="Public sample"
        title="Try an illustrative intern-vs-AI comparison"
        description="This page runs deterministic placeholder calculations in your browser. It does not store inputs, call an LLM, or produce a real staffing recommendation for your organization."
        showTrustBanner
      />

      <Section>
        <SampleCalculator />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          Ready for the authenticated platform with your assumptions, review
          queue, and audit log?{" "}
          <Link
            href="/request-demo"
            className="font-semibold text-gold hover:text-white"
          >
            Request a demo
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
