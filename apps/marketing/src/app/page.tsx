import Link from "next/link";
import { HeroGrid } from "@/components/hero-grid";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { ButtonLink, CtaSection, Section } from "@/components/marketing";

const routeOptions = [
  {
    route: "AI-only",
    cost: "$210",
    turnaround: "2h",
    note: "Fastest",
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
    route: "Engineer-only",
    cost: "$1,120",
    turnaround: "12h",
    note: "Most context",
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
        <div className="mx-auto max-w-3xl text-center">
          <span className="eyebrow mb-2 block">HOW IT WORKS</span>
          <h2 className="font-display text-headline-lg text-white">
            One task. Every viable route.
          </h2>
          <p className="mt-2 font-sans text-body-md text-on-surface-variant">
            See the kind of recommendation ARCHITECT returns.
          </p>
        </div>

        <div className="mx-auto mt-stack-lg max-w-3xl border border-outline-variant bg-black p-stack-md">
          <div className="mb-stack-md flex items-start justify-between gap-stack-md">
            <div>
              <p className="font-sans text-mono-data text-white">
                Resolve recurring webhook failures
              </p>
              <p className="mt-1 font-sans text-body-sm text-on-surface-variant">
                Jira · payment-service · Slack #platform-incidents
              </p>
            </div>
            <span className="shrink-0 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
              Sample only
            </span>
          </div>

          <p className="mb-stack-md font-display text-headline-md text-gold">
            Hybrid: AI analysis + engineer review
          </p>

          <div className="mb-stack-md grid grid-cols-1 gap-stack-sm border-y border-outline-variant py-stack-md sm:grid-cols-3">
            {[
              ["Cost", "$640"],
              ["Turnaround", "6 hours"],
              ["Review", "Required"],
            ].map(([label, value]) => (
              <div key={label} className="text-center sm:text-left">
                <p className="font-display text-headline-md text-white">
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
                    row.recommended ? "text-gold" : "text-white"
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
