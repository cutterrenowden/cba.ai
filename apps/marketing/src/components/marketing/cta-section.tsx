import Link from "next/link";
import { ButtonLink } from "./button";

export function CtaSection({
  eyebrow = "GET STARTED",
  title = "See what the numbers say about your next quarter.",
  primaryLabel = "Request Demo",
  primaryHref = "/request-demo",
  secondaryLabel,
  secondaryHref,
}: {
  eyebrow?: string;
  title?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <section className="section border-t border-outline-variant">
      <div className="container-page text-center">
        <Link
          href="/sample-analysis"
          className="mb-stack-md inline-block border border-gold/30 px-6 py-2"
        >
          <span className="eyebrow">{eyebrow}</span>
        </Link>
        <h2 className="mx-auto mb-stack-lg max-w-3xl font-display text-headline-xl text-on-surface">
          {title}
        </h2>
        <div className="flex flex-wrap justify-center gap-stack-md">
          <ButtonLink href={primaryHref}>{primaryLabel}</ButtonLink>
          {secondaryLabel && secondaryHref ? (
            <ButtonLink href={secondaryHref} variant="secondary">
              {secondaryLabel}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
