import Link from "next/link";
import { AbsorptionFlow } from "@/components/absorption-flow";
import { HeroMotionToggle } from "@/components/hero-motion-toggle";
import {
  ApiIcon,
  ArrowOutwardIcon,
  ChartThresholdIcon,
} from "@/components/icons";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { ButtonLink, CtaSection, Section } from "@/components/marketing";
import {
  ABSORPTION_CEILING_DEFINITION,
  SAMPLE_ABSORPTION,
  SAMPLE_HEADLINE,
} from "@/lib/sample-analysis";

const scenarioRows = [
  {
    scenario: "AI-heavy",
    cost: "$3.4M budgeted ($4.3M realistic)",
    lands: "Feb (stretched)",
    note: "Rejected: misses deadline, reviewer-bound",
    recommended: false,
  },
  {
    scenario: "Balanced hybrid",
    cost: "$3.9M",
    lands: "Dec 12",
    note: "Recommended",
    recommended: true,
  },
  {
    scenario: "Engineer-only",
    cost: "$5.6M",
    lands: "Jan 30",
    note: "Rejected: misses deadline",
    recommended: false,
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="relative flex min-h-[720px] items-center overflow-hidden pt-20">
        <div
          className="absolute bottom-0 right-0 top-20 hidden lg:block"
          style={{
            left: "min(640px, calc(100vw - 384px))",
          }}
        >
          <AbsorptionFlow />
        </div>
        <div className="container-page relative z-10 w-full">
          <div className="grid grid-cols-1 items-center gap-stack-lg">
            <div className="max-w-2xl">
              <h1 className="mb-stack-md font-display text-headline-xl text-on-surface">
                AI ships faster than <br /> you can{" "}
                <AnimatedGradientText
                  speed={0.6}
                  colorFrom="rgb(var(--color-efficiency-from))"
                  colorTo="rgb(var(--color-gold-ink))"
                  className="font-display text-headline-xl"
                >
                  absorb
                </AnimatedGradientText>
                .
              </h1>
              <p className="mb-stack-lg max-w-xl font-sans text-body-lg leading-relaxed text-on-surface-variant">
                Capacity planning for hybrid human + AI engineering teams:
                see what your review capacity can merge, and the plan that
                ships — with math a CFO can sign.
              </p>
              <div className="flex flex-wrap gap-stack-md">
                <ButtonLink href="/sample-analysis">
                  See your absorption ceiling
                </ButtonLink>
                <ButtonLink
                  href="/sample-analysis#methodology"
                  variant="secondary"
                >
                  View Methodology
                </ButtonLink>
              </div>
              <HeroMotionToggle />
            </div>
          </div>
        </div>
      </section>

      <Section borderTop>
        <div className="mx-auto max-w-3xl text-center">
          <span className="eyebrow mb-2 block">HOW IT WORKS</span>
          <h2 className="font-display text-headline-lg text-on-surface">
            One roadmap. Every viable plan.
          </h2>
          <p className="mt-2 font-sans text-body-md text-on-surface-variant">
            An illustrative example of the answer ARCHITECT returns.
          </p>
        </div>

        <div className="mx-auto mt-stack-lg max-w-3xl border border-outline-variant bg-background p-stack-md">
          <div className="mb-stack-md">
            <p className="font-sans text-mono-data text-on-surface">
              {SAMPLE_HEADLINE.question}
            </p>
            <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
              120 engineers · 54 epics · headcount flat · AI budget doubled
            </p>
          </div>

          <p className="font-display text-headline-md text-gold">
            Review capacity supports{" "}
            {SAMPLE_ABSORPTION.supportsPercentOfProposedAiOutput}% of proposed
            AI output — {SAMPLE_ABSORPTION.reviewHoursPerWeekAvailable} review
            h/wk sustained vs{" "}
            {SAMPLE_ABSORPTION.reviewHoursPerWeekRequiredByAiHeavy} needed.
          </p>
          <p className="mb-stack-md mt-1 font-sans text-body-sm text-on-surface-variant">
            {ABSORPTION_CEILING_DEFINITION}
          </p>

          <div className="mb-stack-md grid grid-cols-1 gap-stack-sm border-y border-outline-variant py-stack-md sm:grid-cols-3">
            {[
              [
                "Vs. current merged output",
                SAMPLE_ABSORPTION.ceilingVsCurrentOutput,
              ],
              ["Expected delivery", "Dec 12"],
              ["Vs. naive plan", "-$412k"],
            ].map(([label, value]) => (
              <div key={label} className="text-center sm:text-left">
                <p className="font-display text-headline-md text-on-surface">
                  {value}
                </p>
                <span className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  {label}
                </span>
              </div>
            ))}
          </div>

          <p className="mb-stack-md font-sans text-body-sm text-on-surface-variant">
            &ldquo;Naive plan&rdquo; — the AI-heavy plan as budgeted. With
            rework and review overtime counted it realistically costs $4.3M,
            about $412k more than the recommended hybrid&apos;s $3.9M.
          </p>

          <ul className="divide-y divide-outline-variant border border-outline-variant">
            {scenarioRows.map((row) => (
              <li
                key={row.scenario}
                className={`flex items-center justify-between gap-stack-md px-4 py-3 ${
                  row.recommended ? "bg-surface-container-low" : ""
                }`}
              >
                <span
                  className={`font-sans text-body-sm font-medium ${
                    row.recommended ? "text-gold" : "text-on-surface"
                  }`}
                >
                  {row.scenario}
                </span>
                <span className="font-sans text-body-sm text-on-surface-variant">
                  {row.cost} · {row.lands} · {row.note}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 font-sans text-body-sm text-on-surface-variant">
            Illustrative figures. In the product, every number is computed
            deterministically from your context and backlog — and recomputes
            in seconds when an assumption changes.
          </p>
        </div>

        <div className="mt-stack-md flex justify-center">
          <ButtonLink href="/sample-analysis" variant="secondary">
            Walk through the full sample
          </ButtonLink>
        </div>
      </Section>

      <Section borderTop className="!py-24">
        <div className="grid grid-cols-1 items-center gap-stack-lg md:grid-cols-2">
          <div>
            <span className="eyebrow mb-4 block">GROUNDED IN YOUR DATA</span>
            <h2 className="mb-stack-md font-display text-headline-lg leading-tight text-on-surface">
              Built on the delivery data you already have.
            </h2>
            <p className="mb-stack-md font-sans text-body-md text-on-surface-variant">
              Connect Jira to sync your backlog, or paste one directly. Company
              context — team, rates, review capacity, and AI-usage policy — is
              imported once, confirmed by you, and versioned with provenance.
              Every recommendation traces back to it.
            </p>
            <div className="flex gap-stack-md">
              <Link
                href="/product"
                className="group flex cursor-pointer items-center gap-2"
              >
                <div className="flex h-10 w-10 items-center justify-center border border-outline-variant bg-background transition-colors group-hover:border-gold">
                  <ChartThresholdIcon className="text-on-surface" />
                </div>
                <span className="font-sans text-[10px] uppercase tracking-widest text-on-surface">
                  Product Overview
                </span>
              </Link>
              <Link
                href="/sample-analysis"
                className="group flex cursor-pointer items-center gap-2"
              >
                <div className="flex h-10 w-10 items-center justify-center border border-outline-variant bg-background transition-colors group-hover:border-gold">
                  <ApiIcon className="text-on-surface" />
                </div>
                <span className="font-sans text-[10px] uppercase tracking-widest text-on-surface">
                  Sample Analysis
                </span>
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-gutter">
            <div className="group border border-outline-variant bg-background p-stack-md transition-colors hover:border-gold">
              <div className="mb-stack-md flex justify-between">
                <img
                  alt="Jira logo"
                  className="h-8 w-auto grayscale transition-all group-hover:grayscale-0"
                  src="/logos/jira.svg"
                  width={29}
                  height={32}
                />
                <ArrowOutwardIcon className="text-on-surface-variant/60 transition-colors group-hover:text-gold" />
              </div>
              <h3 className="mb-2 font-sans text-label-caps uppercase tracking-widest text-on-surface">
                Jira Cloud
              </h3>
              <p className="font-sans text-body-sm text-on-surface-variant">
                Available today: read-only backlog sync into normalized work
                items, per tenant.
              </p>
            </div>
            <div className="group border border-outline-variant bg-background p-stack-md transition-colors hover:border-gold">
              <div className="mb-stack-md flex justify-between">
                <span className="font-display text-headline-md text-on-surface">
                  Roadmap
                </span>
                <ArrowOutwardIcon className="text-on-surface-variant/60 transition-colors group-hover:text-gold" />
              </div>
              <h3 className="mb-2 font-sans text-label-caps uppercase tracking-widest text-on-surface">
                GitHub &amp; AI-tool usage
              </h3>
              <p className="font-sans text-body-sm text-on-surface-variant">
                On the roadmap: measured review capacity from pull-request
                data and real agent spend from your AI tools.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <CtaSection />
    </>
  );
}
