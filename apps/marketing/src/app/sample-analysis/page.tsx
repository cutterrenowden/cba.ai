import type { Metadata } from "next";
import Link from "next/link";
import { SampleCalculator } from "@/components/sample-calculator";
import { TrustBanner } from "@/components/trust-banner";

export const metadata: Metadata = {
  title: "Sample analysis",
};

export default function SampleAnalysisPage() {
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-16 sm:py-20">
          <p className="eyebrow">Public sample</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950">
            Try an illustrative intern-vs-AI comparison
          </h1>
          <p className="prose-muted mt-4 max-w-3xl">
            This page runs deterministic placeholder calculations in your
            browser. It does not store inputs, call an LLM, or produce a real
            staffing recommendation for your organization.
          </p>
          <div className="mt-6 max-w-3xl">
            <TrustBanner />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-page">
          <SampleCalculator />
          <p className="mt-8 text-sm text-slate-600">
            Ready for the authenticated platform with your assumptions, review
            queue, and audit log?{" "}
            <Link href="/request-demo" className="font-semibold text-brand-700">
              Request a demo
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
