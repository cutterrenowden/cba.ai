import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Layout for the unauthenticated auth screens (forgot password, reset
 * password, accept invitation). Matches `/login` so the whole signed-out
 * experience reads as one product.
 *
 * Theme integrity (audit BL-15): surface tokens only — no hardcoded black
 * paired with theme-following text tokens, so light mode renders legibly.
 */
export function AuthPageShell({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background px-4 text-on-surface">
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center focus:outline-none"
      >
        <p className="text-center font-display text-3xl tracking-wide text-on-surface">
          ARCHITECT
        </p>

        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface p-stack-md">
          <h1 className="font-display text-headline-md text-on-surface">{title}</h1>
          {intro ? (
            <p className="mb-stack-sm mt-2 font-plan-sans text-body-sm text-on-surface-variant">
              {intro}
            </p>
          ) : null}
          <div className="mt-stack-sm">{children}</div>
          {footer ? <div className="mt-stack-md">{footer}</div> : null}
        </div>
      </main>
      <footer className="mx-auto w-full max-w-md pb-4 text-center font-plan-sans text-xs text-on-surface-variant">
        ARCHITECT provides planning analysis, not legal, financial, tax, or
        employment advice.{" "}
        <Link
          href="/legal"
          className="rounded-plan text-gold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Legal notice
        </Link>
        .
      </footer>
    </div>
  );
}
