import Link from "next/link";
import { HeroGrid } from "@/components/hero-grid";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import {
  ButtonLink,
  CtaSection,
  DataTable,
  DataTableRow,
  Section,
} from "@/components/marketing";

const alternativeRows = [
  {
    route: "AI-only",
    cost: "$210",
    turnaround: "2 hours",
    tradeoff: "Fastest; needs more review",
  },
  {
    route: "Hybrid",
    cost: "$640",
    turnaround: "6 hours",
    tradeoff: "Balances speed and judgment",
  },
  {
    route: "Engineer-only",
    cost: "$1,120",
    turnaround: "12 hours",
    tradeoff: "Most domain context",
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="relative flex min-h-[720px] items-center overflow-hidden pt-20">
        <div
          className="pointer-events-none absolute bottom-0 right-0 top-20 hidden lg:block"
          style={{
            left: "min(720px, calc(100vw - 304px))",
          }}
          aria-hidden
        >
          <HeroGrid />
        </div>
        <div className="container-page relative z-10 w-full">
          <div className="grid grid-cols-1 items-center gap-stack-lg">
            <div className="max-w-2xl">
              <h1 className="mb-stack-md font-display text-headline-xl text-white">
                The Architecture <br /> of{" "}
                <AnimatedGradientText
                  speed={0.6}
                  colorFrom="#ffffff"
                  colorTo="#D4AF37"
                  className="font-display text-headline-xl"
                >
                  Efficiency
                </AnimatedGradientText>
                .
              </h1>
              <p className="mb-stack-lg max-w-xl font-sans text-body-lg leading-relaxed text-on-surface-variant">
                ARCHITECT reads your Jira and Slack activity, then checks it
                against current AI model pricing and capability. The result: a
                clear, cost-effective recommendation — AI, your team, or both.
              </p>
              <div className="flex flex-wrap gap-stack-md">
                <ButtonLink href="/sample-analysis">Analyze Stack</ButtonLink>
                <ButtonLink href="/product" variant="secondary">
                  View Methodology
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Section borderTop>
        <div className="mb-stack-lg">
          <div>
            <span className="eyebrow mb-2 block">HOW IT WORKS</span>
            <h2 className="font-display text-headline-lg text-white">
              One task. Every viable route.
            </h2>
            <p className="mt-2 font-sans text-body-sm italic text-on-surface-variant">
              ARCHITECT turns work already visible in Jira and Slack into a
              cost-benefit comparison your team can review.
            </p>
          </div>
        </div>
        <div className="border border-outline-variant bg-black p-stack-md">
          <div className="flex flex-col justify-between gap-stack-md border-b border-outline-variant pb-stack-md md:flex-row md:items-start">
            <div>
              <span className="eyebrow mb-3 block">ILLUSTRATIVE TASK</span>
              <h3 className="font-display text-headline-md text-white">
                Resolve recurring webhook failures
              </h3>
              <p className="mt-2 font-sans text-body-sm text-on-surface-variant">
                Jira: payment-service reliability · Slack: #platform-incidents
              </p>
            </div>
            <p className="font-sans text-body-sm italic text-on-surface-variant">
              Sample only — not a live recommendation.
            </p>
          </div>

          <div className="grid gap-stack-md py-stack-md md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div>
              <span className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                Recommended route
              </span>
              <p className="mt-2 font-display text-headline-md text-gold">
                Hybrid: AI analysis + engineer review
              </p>
              <p className="mt-2 max-w-2xl font-sans text-body-sm text-on-surface-variant">
                Fast enough for the deadline, with domain review on the risky
                parts.
              </p>
            </div>
          </div>

          <div className="grid border-y border-outline-variant md:grid-cols-3">
            {[
              ["Expected total cost", "$640"],
              ["Expected turnaround", "6 hours"],
              ["Human review", "Required"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-outline-variant p-stack-md last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
              >
                <span className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
                  {label}
                </span>
                <p className="mt-2 font-display text-headline-md text-gold">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-stack-md">
            <h3 className="mb-3 font-sans text-label-caps uppercase tracking-widest text-white">
              Options considered
            </h3>
            <DataTable
              columns={[
                "ROUTE",
                "TOTAL COST",
                "TURNAROUND",
                "PRIMARY TRADEOFF",
              ]}
            >
              {alternativeRows.map((row) => (
                <DataTableRow
                  key={row.route}
                  cells={[
                    row.route === "Hybrid" ? (
                      <span key="route" className="text-gold">
                        {row.route}
                      </span>
                    ) : (
                      row.route
                    ),
                    row.cost,
                    row.turnaround,
                    row.tradeoff,
                  ]}
                />
              ))}
            </DataTable>
            <p className="mt-4 font-sans text-body-sm text-on-surface-variant">
              Sample inputs and placeholder assumptions. The product makes
              assumptions, costs, risks, and review requirements visible before
              a decision is made.
            </p>
            <ButtonLink
              href="/sample-analysis"
              variant="secondary"
              className="mt-stack-md"
            >
              Try a sample comparison
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid grid-cols-1 items-center gap-stack-lg md:grid-cols-2">
          <div>
            <span className="eyebrow mb-4 block">CONNECTIVITY</span>
            <h2 className="mb-stack-md font-display text-headline-lg leading-tight text-white">
              Built on the tools you already use.
            </h2>
            <p className="mb-stack-md font-sans text-body-md text-on-surface-variant">
              Connect ARCHITECT to Jira and Slack — no new systems or
              migration. It reads sprint activity and team conversations to
              ground every recommendation in what&apos;s actually happening, not
              guesswork.
            </p>
            <div className="flex gap-stack-md">
              <Link
                href="/product"
                className="group flex cursor-pointer items-center gap-2"
              >
                <div className="flex h-10 w-10 items-center justify-center border border-white/10 bg-black transition-colors group-hover:border-gold">
                  <span className="material-symbols-outlined text-white">
                    data_thresholding
                  </span>
                </div>
                <span className="font-sans text-[10px] uppercase tracking-widest text-white">
                  Documentation
                </span>
              </Link>
              <Link
                href="/product"
                className="group flex cursor-pointer items-center gap-2"
              >
                <div className="flex h-10 w-10 items-center justify-center border border-white/10 bg-black transition-colors group-hover:border-gold">
                  <span className="material-symbols-outlined text-white">
                    api
                  </span>
                </div>
                <span className="font-sans text-[10px] uppercase tracking-widest text-white">
                  API Reference
                </span>
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-gutter">
            <div className="group border border-outline-variant bg-black p-stack-md transition-colors hover:border-gold">
              <div className="mb-stack-md flex justify-between">
                <img
                  alt="Jira logo"
                  className="h-8 grayscale transition-all group-hover:grayscale-0"
                  src="https://cdn.worldvectorlogo.com/logos/jira-1.svg"
                />
                <span className="material-symbols-outlined text-white/40 transition-colors group-hover:text-gold">
                  arrow_outward
                </span>
              </div>
              <h3 className="mb-2 font-sans text-label-caps uppercase tracking-widest text-white">
                Jira Cloud
              </h3>
              <p className="font-sans text-body-sm text-on-surface-variant">
                Sync sprint velocity and resource allocation metrics in
                real-time.
              </p>
            </div>
            <div className="group border border-outline-variant bg-black p-stack-md transition-colors hover:border-gold">
              <div className="mb-stack-md flex justify-between">
                <img
                  alt="Slack logo"
                  className="h-8 grayscale transition-all group-hover:grayscale-0"
                  src="https://cdn.worldvectorlogo.com/logos/slack-new-logo.svg"
                />
                <span className="material-symbols-outlined text-white/40 transition-colors group-hover:text-gold">
                  arrow_outward
                </span>
              </div>
              <h3 className="mb-2 font-sans text-label-caps uppercase tracking-widest text-white">
                Slack Enterprise
              </h3>
              <p className="font-sans text-body-sm text-on-surface-variant">
                Extract workflow bottlenecks from conversation metadata
                patterns.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <CtaSection />
    </>
  );
}
