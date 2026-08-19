import Link from "next/link";
import { HeroGrid } from "@/components/hero-grid";
import {
  ApiIcon,
  ArrowOutwardIcon,
  ChartThresholdIcon,
} from "@/components/icons";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { ButtonLink, CtaSection, Section } from "@/components/marketing";

const routeOptions = [
  {
    scenario: "AI-heavy",
    cost: "$3.4M budgeted ($4.3M realistic)",
    lands: "Feb — stretched",
    note: "7 weeks past the deadline",
    recommended: false,
  },
  {
    route: "Hybrid",
    cost: "$640",
    turnaround: "6h",
    note: "Recommended",
    recommended: true,
  },
  {
    scenario: "Engineer-led",
    cost: "$5.6M",
    lands: "Jan 30",
    note: "6 weeks past the deadline",
    recommended: false,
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
              <h1 className="mb-stack-md font-display text-headline-xl text-on-surface">
                The Architecture <br /> of{" "}
                <AnimatedGradientText
                  speed={0.6}
                  colorFrom="rgb(var(--color-efficiency-from))"
                  colorTo="rgb(var(--color-gold))"
                  className="font-display text-headline-xl"
                >
                  Efficiency
                </AnimatedGradientText>
                .
              </h1>
              <p className="mb-stack-lg max-w-xl font-sans text-body-lg leading-relaxed text-on-surface-variant">
                ARCHITECT reads your Jira and Slack activity, then checks it
                against current AI model pricing and capability. The result: a
                clear, cost-effective recommendation: AI, your team, or both.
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
        <div className="mx-auto max-w-3xl text-center">
          <span className="eyebrow mb-2 block">HOW IT WORKS</span>
          <h2 className="font-display text-headline-lg text-on-surface">
            One task. Every viable route.
          </h2>
          <p className="mt-2 font-sans text-body-md text-on-surface-variant">
            See the kind of recommendation ARCHITECT returns.
          </p>
        </div>

        <div className="mx-auto mt-stack-lg max-w-3xl border border-outline-variant bg-background p-stack-md">
          <div className="mb-stack-md">
            <p className="font-sans text-mono-data text-on-surface">
              Resolve recurring webhook failures
            </p>
            <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
              Jira · payment-service · Slack #platform-incidents
            </p>
          </div>

          <p className="mb-stack-md font-display text-headline-md text-gold">
            Hybrid: AI analysis + engineer review
          </p>

          <div className="mb-stack-md grid grid-cols-1 gap-stack-sm border-y border-outline-variant py-stack-md sm:grid-cols-3">
            {[
              ["Cost", "$640"],
              ["Turnaround", "6 hours"],
              ["Confidence", "High"],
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

          <ul className="divide-y divide-outline-variant border border-outline-variant">
            {routeOptions.map((row) => (
              <li
                key={row.route}
                className={`flex items-center justify-between gap-stack-md px-4 py-3 ${
                  row.recommended ? "bg-surface-container-low" : ""
                }`}
              >
                <span
                  className={`font-sans text-body-sm font-medium ${
                    row.recommended ? "text-gold" : "text-on-surface"
                  }`}
                >
                  {row.route}
                </span>
                <span className="font-sans text-body-sm text-on-surface-variant">
                  {row.cost} · {row.turnaround} · {row.note}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-stack-md flex justify-center">
          <ButtonLink href="/sample-analysis" variant="secondary">
            Try a sample comparison
          </ButtonLink>
        </div>
      </Section>

      <Section borderTop className="!py-24">
        <div className="grid grid-cols-1 items-center gap-stack-lg md:grid-cols-2">
          <div>
            <span className="eyebrow mb-4 block">CONNECTIVITY</span>
            <h2 className="mb-stack-md font-display text-headline-lg leading-tight text-on-surface">
              Built on the tools you already use.
            </h2>
            <p className="mb-stack-md font-sans text-body-md text-on-surface-variant">
              Connect ARCHITECT to Jira and Slack. No new systems or
              migration. It reads sprint activity and team conversations to
              ground every recommendation in what&apos;s actually happening, not
              guesswork.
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
                Sync sprint velocity and resource allocation metrics in
                real-time.
              </p>
            </div>
            <div className="group border border-outline-variant bg-background p-stack-md transition-colors hover:border-gold">
              <div className="mb-stack-md flex justify-between">
                <img
                  alt="Slack logo"
                  className="h-8 w-auto grayscale transition-all group-hover:grayscale-0"
                  src="/logos/slack.svg"
                  width={32}
                  height={32}
                />
                <ArrowOutwardIcon className="text-on-surface-variant/60 transition-colors group-hover:text-gold" />
              </div>
              <h3 className="mb-2 font-sans text-label-caps uppercase tracking-widest text-on-surface">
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
