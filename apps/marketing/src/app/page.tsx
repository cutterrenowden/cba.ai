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

const matrixRows = [
  {
    category: "Straight AI",
    efficiency: "98.4%",
    latency: "142",
    cost: "$0.0024",
    status: "Optimized",
    statusClass: "border-gold text-gold",
  },
  {
    category: "AI + Intern",
    efficiency: "82.1%",
    latency: "4,200",
    cost: "$1.2400",
    status: "Balanced",
    statusClass: "border-outline-variant text-on-surface-variant",
  },
  {
    category: "Intern",
    efficiency: "45.0%",
    latency: "12,400",
    cost: "$12.5000",
    status: "Inefficient",
    statusClass: "border-white/20 text-on-surface-variant",
  },
  {
    category: "Worker",
    efficiency: "61.5%",
    latency: "N/A",
    cost: "$45.0000",
    status: "Legacy",
    statusClass: "border-white/20 text-on-surface-variant",
  },
];

function StatusBadge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={`inline-block rounded border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${className}`}
    >
      {label}
    </span>
  );
}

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
                Precise cost prediction for Jira and Slack workflows. Aligning AI,
                human capital, and strategy into a single architectural framework.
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
        <div className="mb-stack-lg flex items-end justify-between">
          <div>
            <span className="eyebrow mb-2 block">BENCHMARKING</span>
            <h2 className="font-display text-headline-lg text-white">
              Prediction Matrix
            </h2>
            <p className="mt-2 font-sans text-body-sm italic text-on-surface-variant">
              Illustrative sample data — not live benchmarks.
            </p>
          </div>
          <div className="hidden text-right md:block">
            <p className="font-sans text-body-sm italic text-on-surface-variant">
              Refreshed: Today, 08:00 GMT
            </p>
          </div>
        </div>
        <DataTable
          columns={[
            "MODEL CATEGORY",
            "EFFICIENCY RATING",
            "LATENCY (MS)",
            "MONTHLY UNIT COST",
            "STATUS",
          ]}
        >
          {matrixRows.map((row) => (
            <DataTableRow
              key={row.category}
              cells={[
                row.category,
                <span key="eff" className="text-gold">
                  {row.efficiency}
                </span>,
                row.latency,
                row.cost,
                <StatusBadge
                  key="status"
                  label={row.status}
                  className={row.statusClass}
                />,
              ]}
            />
          ))}
        </DataTable>
      </Section>

      <Section>
        <div className="grid grid-cols-1 items-center gap-stack-lg md:grid-cols-2">
          <div>
            <span className="eyebrow mb-4 block">CONNECTIVITY</span>
            <h2 className="mb-stack-md font-display text-headline-lg leading-tight text-white">
              Bespoke Integrations for the Enterprise Core.
            </h2>
            <p className="mb-stack-md font-sans text-body-md text-on-surface-variant">
              Architect maps directly to your existing communication and project
              management channels. No migration required—only enlightenment.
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
