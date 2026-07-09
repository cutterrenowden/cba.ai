import type { ReactNode } from "react";
import { TrustBanner } from "@/components/trust-banner";

export function PageHeader({
  eyebrow,
  title,
  description,
  showTrustBanner = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  showTrustBanner?: boolean;
}) {
  return (
    <section className="border-b border-outline-variant">
      <div className="container-page py-stack-lg">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-headline-xl text-white">
          {title}
        </h1>
        {description ? (
          <p className="prose-muted mt-4 max-w-3xl">{description}</p>
        ) : null}
        {showTrustBanner ? (
          <div className="mt-6 max-w-3xl">
            <TrustBanner />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function Section({
  children,
  className = "",
  borderTop = false,
}: {
  children: ReactNode;
  className?: string;
  borderTop?: boolean;
}) {
  return (
    <section
      className={`section ${borderTop ? "border-t border-outline-variant" : ""} ${className}`}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}
