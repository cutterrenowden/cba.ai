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
        title="Watch ARCHITECT read the work."
        description="It scans Jira and Slack context, sizes the task, and recommends a route."
      />

      <Section>
        <SampleDemo />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          Want the version with Jira, Slack, review queues, and audit logs?{" "}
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
