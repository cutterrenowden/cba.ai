import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/marketing";
import { SampleDemo } from "@/components/sample-demo";

export const metadata: Metadata = {
  title: "Sample analysis",
};

export default function SampleAnalysisPage() {
  return (
    <>
      <PageHeader
        eyebrow="Public sample"
        title="Watch ARCHITECT plan a quarter."
        description="ARCHITECT reads a sample Jira backlog, profiles the work, and ranks human, AI, and hybrid staffing scenarios by cost, timeline, and risk."
      />

      <Section>
        <SampleDemo />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          Want the full product — Jira sync, review queues, exports, and
          audit logs — on your own backlog?{" "}
          <Link
            href="/request-demo"
            className="font-semibold text-gold hover:text-on-surface"
          >
            Request a demo
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
