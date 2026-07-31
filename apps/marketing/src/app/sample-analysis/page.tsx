import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/marketing";
import { SampleDemo } from "@/components/sample-demo";
import { ABSORPTION_CEILING_DEFINITION } from "@/lib/sample-analysis";

export const metadata: Metadata = {
  title: "Sample analysis",
};

export default function SampleAnalysisPage() {
  return (
    <>
      <PageHeader
        eyebrow="Public sample"
        title="Watch ARCHITECT plan a quarter."
        description={`It reads a synthetic Jira backlog, profiles the work, computes the absorption ceiling, and ranks staffing scenarios. ${ABSORPTION_CEILING_DEFINITION} Workspaces and figures are fictional.`}
      />

      <Section>
        <SampleDemo />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          {ABSORPTION_CEILING_DEFINITION} Want the full product — Jira sync,
          review queues, exports, and audit logs — on your own backlog?{" "}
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
