import type { Metadata } from "next";
import Link from "next/link";
import { CtaSection, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Methodology",
};

/**
 * The standalone cost-model methodology page (audit BL-22, cycle-2
 * extension): the formula reference behind every number the product
 * shows. Content follows docs/cost-model.md and states the planning
 * engine's default constants (verified against the engine's
 * DEFAULT_PLAN_COST_CONFIG); deliberately NO pasted demo totals — worked
 * numbers live on the sample analysis, computed presentation from fixed
 * data, so this page cannot drift from the engine's output.
 */

const buckets = [
  {
    name: "Labor",
    formula:
      "Consumed effort hours × the resource's fully loaded hourly rate range (interns carry a 1.5× ramp factor).",
    applies: "Every human assignment: employees, contractors, interns.",
  },
  {
    name: "AI usage (tokens)",
    formula:
      "Effort hours × token throughput (30k input / 15k output tokens per effort hour) × the model's price per million tokens × a retry factor of 1 ÷ model reliability.",
    applies: "Every AI-agent assignment.",
  },
  {
    name: "AI orchestration (labor)",
    formula:
      "0.15 human hours per AI effort-hour at the plan's average human rate — specifying, steering, integrating, and accepting agent work, priced into engineering labor.",
    applies: "Every AI-agent assignment.",
  },
  {
    name: "Reviewer / QA / security review",
    formula:
      "Review-chain hours × the reviewing resource's rate, floored at the AI-review policy minimum.",
    applies:
      "Every work packet's review chain — the same chain shape whether a human or an agent executed the work.",
  },
  {
    name: "Mentoring",
    formula: "Mentorship hours per week × plan duration × the mentor's rate.",
    applies: "Plans that staff interns.",
  },
  {
    name: "Coordination",
    formula:
      "k · n(n−1)/2 × the average human rate × weeks, with k = 0.05 and n = the number of people on the plan.",
    applies: "All humans on the plan.",
  },
  {
    name: "Rework",
    formula:
      "Rework probability × 30% of the affected cost — with the AI-generated share repriced at the human fix rate, never at token rates.",
    applies: "Every work packet.",
  },
];

const principles = [
  {
    title: "Human time is never free",
    body: "People are priced at fully loaded hourly rates whether or not they are already on payroll — an opportunity-cost basis. An engineer-led plan is not “free because we already pay them”: the hours it consumes are hours unavailable to everything else. The same rule prices the human hours inside AI-heavy plans.",
  },
  {
    title: "Review is priced the same everywhere",
    body: "Review chains attach per work packet, not per scenario, so every plan over the same backlog carries the same review obligations. That is also why review capacity — not agent speed — is usually the binding constraint.",
  },
  {
    title: "Rework is human work at human rates",
    body: "When AI output needs rework, the affected share is repriced at the reviewing engineer's rate. Without this rule, AI-heavy plans would show near-zero rework cost — reworking cheap tokens is arithmetically free — while human plans pay full price.",
  },
  {
    title: "AI compute is token-metered",
    body: "Model reliability below 1.0 adds a retry factor to token spend. Regeneration is cheap; the human cost of unreliability is captured where it actually lands — in review and rework.",
  },
];

const simplifications = [
  "AI seat and subscription costs are not modeled — only metered tokens. Organizations paying per-seat agent licenses can fold that into an agent's hourly cost.",
  "Cached-token and batch pricing discounts are not modeled; token costs assume the model's standard input/output rates.",
  "The AI-orchestration fraction (0.15 human hours per AI effort-hour) is an asserted constant, reported as an assumption; it is not yet calibrated from usage data.",
  "Token throughput per effort hour (30k in / 15k out) is an asserted constant, reported as an assumption on every analysis; it is not yet calibrated from usage data.",
  "The coordination constant k = 0.05 is an asserted, Brooks’s-law-shaped pairwise term, also reported as an assumption.",
  "Range arithmetic is component-wise (no correlation model), so ranges are conservative.",
  "Rework probability defaults to 0.15, is overridden by measured history when provided, and calibrates from logged outcomes — every analysis labels which of these applied.",
];

export default function MethodologyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Methodology"
        title="How every number is priced."
        description="One deterministic cost function prices every scenario — engineer-led, AI-heavy, hybrid, intern, contractor — over the same buckets, so comparisons are apples-to-apples by construction. No language model computes a number."
      />

      <Section>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">The cost model</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            One cost function, identical for every scenario.
          </h2>
          <p className="mt-3 font-sans text-body-sm leading-relaxed text-on-surface-variant">
            Every cost and duration is an O–E–P range: optimistic – expected –
            pessimistic. The constants below are the engine defaults; every
            analysis lists the assumptions it actually used, with their
            provenance, next to its results.
          </p>
        </div>
        <div className="w-full overflow-x-auto border-y border-outline-variant">
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-high/60 text-left">
                <th className="px-4 py-3 font-sans text-label-caps uppercase tracking-widest text-on-surface">
                  Bucket
                </th>
                <th className="px-4 py-3 font-sans text-label-caps uppercase tracking-widest text-on-surface">
                  Formula
                </th>
                <th className="px-4 py-3 font-sans text-label-caps uppercase tracking-widest text-on-surface">
                  Applies to
                </th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((bucket) => (
                <tr key={bucket.name} className="border-b border-outline-variant last:border-b-0">
                  <td className="px-4 py-4 align-top font-sans text-body-sm font-semibold text-on-surface">
                    {bucket.name}
                  </td>
                  <td className="px-4 py-4 align-top font-sans text-body-sm leading-relaxed text-on-surface-variant">
                    {bucket.formula}
                  </td>
                  <td className="px-4 py-4 align-top font-sans text-body-sm leading-relaxed text-on-surface-variant">
                    {bucket.applies}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section borderTop>
        <div className="mb-stack-md max-w-2xl">
          <span className="eyebrow">Accounting principles</span>
          <h2 className="mt-2 font-display text-headline-lg text-on-surface">
            The rules that keep comparisons honest.
          </h2>
        </div>
        <div className="grid gap-x-stack-lg border-y border-outline-variant md:grid-cols-2">
          {principles.map((item) => (
            <div
              key={item.title}
              className="border-t border-outline-variant py-5 first:border-t-0 md:even:border-l md:even:pl-stack-lg md:[&:nth-child(2)]:border-t-0"
            >
              <h3 className="font-display text-headline-md text-on-surface">{item.title}</h3>
              <p className="mt-2 font-sans text-body-sm leading-relaxed text-on-surface-variant">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section borderTop>
        <div className="grid gap-stack-lg lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="eyebrow">Known simplifications</span>
            <h2 className="mt-2 font-display text-headline-lg text-on-surface">
              Documented, deliberate.
            </h2>
            <p className="mt-3 font-sans text-body-sm leading-relaxed text-on-surface-variant">
              A model you can audit states what it leaves out.
            </p>
          </div>
          <ul className="space-y-3 font-sans text-body-sm leading-relaxed text-on-surface-variant">
            {simplifications.map((item) => (
              <li key={item} className="border-b border-outline-variant/60 pb-3 last:border-b-0">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-stack-md font-sans text-body-sm text-on-surface-variant">
          See the numbers at work in the{" "}
          <Link
            href="/sample-analysis"
            className="font-semibold text-gold underline underline-offset-4 hover:text-on-surface"
          >
            sample analysis walkthrough
          </Link>{" "}
          — a fixed, illustrative dataset with every scenario&apos;s ranges
          and rejection reasons.
        </p>
      </Section>

      <CtaSection title="See the same engine compute from your own backlog, capacity, and policies." />
    </>
  );
}
