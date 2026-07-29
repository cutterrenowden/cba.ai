import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Layout for the unauthenticated auth screens (forgot password, reset
 * password, accept invitation). Matches `/login` so the whole signed-out
 * experience reads as one product.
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
    <div className="flex min-h-screen flex-col bg-black px-4 text-on-surface">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <p className="text-center font-display text-3xl tracking-wide text-white">
          ARCHITECT
        </p>

        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface p-stack-md">
          <h1 className="font-display text-headline-md text-white">{title}</h1>
          {intro ? (
            <p className="mb-stack-sm mt-2 font-plan-sans text-body-sm text-on-surface-variant">
              {intro}
            </p>
          ) : null}
          <div className="mt-stack-sm">{children}</div>
          {footer ? <div className="mt-stack-md">{footer}</div> : null}
        </div>
      </div>
      <footer className="mx-auto w-full max-w-md pb-4 text-center font-plan-sans text-xs text-on-surface-variant">
        ARCHITECT provides planning analysis, not legal, financial, tax, or
        employment advice.{" "}
        <Link
          href="/legal"
          className="rounded-plan text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Legal notice
        </Link>
        .
      </footer>
    </div>
  );
}
