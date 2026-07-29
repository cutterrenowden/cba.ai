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
        title="Watch a quarter get planned."
        description="A fixed, illustrative walkthrough of the product's output: the absorption ceiling, ranked staffing scenarios with cost ranges, and the assumptions that would flip the recommendation."
      />

      <Section>
        <SampleDemo />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          Want this computed from your own backlog, capacity, and policies —
          with review gates and audit logs?{" "}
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
