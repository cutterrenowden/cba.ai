import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <section className="border-b border-outline-variant pt-20">
      <div className="container-page py-16 md:py-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-headline-xl text-on-surface">
          {title}
        </h1>
        {description ? (
          <p className="prose-muted mt-4 max-w-3xl">{description}</p>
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
