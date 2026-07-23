import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Legal notice",
};

const notices = [
  {
    title: "Information only",
    body: "ARCHITECT content, demos, sample analyses, and product outputs are provided for planning and evaluation.",
  },
  {
    title: "No professional advice",
    body: "ARCHITECT does not provide legal, financial, tax, accounting, employment, or compliance advice.",
  },
  {
    title: "No guaranteed outcome",
    body: "Results depend on your inputs, assumptions, integrations, policies, and operating context.",
  },
  {
    title: "Qualified review",
    body: "Review important business, staffing, financial, and compliance decisions with qualified professionals.",
  },
];

export default function LegalNoticePage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Legal notice"
        description="A concise notice for evaluating and using ARCHITECT."
      />

      <Section>
        <div className="grid gap-gutter md:grid-cols-2">
          {notices.map((notice) => (
            <article
              key={notice.title}
              className="border border-outline-variant p-stack-md"
            >
              <h2 className="font-display text-headline-md text-on-surface">
                {notice.title}
              </h2>
              <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                {notice.body}
              </p>
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
