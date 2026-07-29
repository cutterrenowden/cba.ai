import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section } from "@/components/marketing";
import { SampleDemo } from "@/components/sample-demo";
import {
  ABSORPTION_CEILING_DEFINITION,
  SAMPLE_INTRO,
} from "@/lib/sample-analysis";

export const metadata: Metadata = {
  title: "Sample analysis",
};

export default function SampleAnalysisPage() {
  return (
    <>
      <PageHeader
        eyebrow="Illustrative sample — fixed data"
        title={SAMPLE_INTRO.title}
        description={SAMPLE_INTRO.subtitle}
      />

      <Section>
        <p className="mb-stack-md max-w-3xl font-sans text-body-md text-on-surface-variant">
          {ABSORPTION_CEILING_DEFINITION}
        </p>
        <SampleDemo />
        <p className="mt-8 font-sans text-body-sm text-on-surface-variant">
          Want this computed from your own backlog, capacity, and policies —
          with review gates and audit logs?{" "}
          <Link
            href="/request-demo"
            className="font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
          >
            Request a demo
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
