import type { Metadata } from "next";
import Link from "next/link";
import { DemoRequestForm } from "@/components/demo-request-form";
import { TrustBanner } from "@/components/trust-banner";

export const metadata: Metadata = {
  title: "Request demo",
};

export default function RequestDemoPage() {
  return (
    <section className="section">
      <div className="container-page grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="eyebrow">Request demo</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
            See the authenticated decision-support platform
          </h1>
          <p className="prose-muted mt-4">
            We will walk through task and program analysis, assumption
            governance, human review, audit logs, and report export — with the
            product boundaries intact.
          </p>
          <div className="mt-6">
            <TrustBanner />
          </div>
          <p className="mt-6 text-sm text-slate-600">
            Prefer a self-serve preview first?{" "}
            <Link href="/sample-analysis" className="font-semibold text-brand-700">
              Try the sample analysis
            </Link>
            .
          </p>
        </div>
        <DemoRequestForm />
      </div>
    </section>
  );
}
