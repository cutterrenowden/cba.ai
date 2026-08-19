import Link from "next/link";

export const metadata = { title: "Sign in" };

/**
 * Branded sign-in. First screen most users ever see, so it carries the
 * black/gold identity and a one-line value statement instead of internal
 * jargon. Form markup (action, field names) is unchanged; the login route
 * and rate limiting behave exactly as before.
 *
 * Theme integrity (audit BL-15): the page uses surface tokens throughout —
 * never a hardcoded black paired with theme-following text tokens — so it
 * renders correctly in both light and dark mode. The wrong-password error
 * is announced (`role="alert"`) and associated with both fields via
 * `aria-invalid` / `aria-describedby` (WCAG 3.3.1).
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const isProduction = process.env.NODE_ENV === "production";
  const hasError = Boolean(params.error);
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
        <p className="mt-2 text-center font-plan-sans text-body-sm text-on-surface-variant">
          Turn your backlog into ranked staffing scenarios with cost and
          timeline ranges you can defend.
        </p>

        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface p-stack-md">
          <h1 className="mb-stack-sm font-display text-headline-md text-on-surface">
            Sign in
          </h1>
          {hasError ? (
            <p
              id="login-error"
              role="alert"
              className="mb-3 rounded-plan border border-rose/60 bg-rose/10 p-2 font-plan-sans text-body-sm text-rose"
            >
              Invalid email or password.
            </p>
          ) : null}
          <form action="/api/login" method="post" className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant"
              >
                Work email
              </label>
              <input
                className="w-full rounded-plan border border-outline-variant bg-background px-3 py-2 font-plan-sans text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={isProduction ? undefined : "manager@acme.test"}
                aria-invalid={hasError ? true : undefined}
                aria-describedby={hasError ? "login-error" : undefined}
                required
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1 block font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant"
              >
                Password
              </label>
              <input
                className="w-full rounded-plan border border-outline-variant bg-background px-3 py-2 font-plan-sans text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={hasError ? true : undefined}
                aria-describedby={hasError ? "login-error" : undefined}
                required
              />
              {/* After the input in DOM order: tabbing from email lands on
                  the password field, not a link (a11y pass: typing after
                  one Tab put the password into a focused link). */}
              <p className="mt-1 text-right">
                <Link
                  href="/forgot-password"
                  className="rounded-plan font-plan-sans text-xs text-gold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Forgot password?
                </Link>
              </p>
            </div>
            <button
              className="w-full rounded-plan bg-gold px-6 py-2 font-plan-sans text-label-caps font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
              type="submit"
            >
              Sign in
            </button>
          </form>
          {!isProduction ? (
            <p className="mt-4 font-plan-sans text-xs text-on-surface-variant">
              Local demo accounts: admin@acme.test, manager@acme.test,
              finance@acme.test, reviewer@acme.test — password printed by{" "}
              <code>pnpm db:seed</code> (or your <code>SEED_DEMO_PASSWORD</code>).
            </p>
          ) : null}
        </div>
      </main>
      <footer className="mx-auto w-full max-w-md pb-4 text-center font-plan-sans text-xs text-on-surface-variant">
        ARCHITECT provides planning analysis, not legal, financial, tax, or
        employment advice.{" "}
        <Link
          href="/legal"
          className="text-gold underline underline-offset-4"
        >
          Legal notice
        </Link>
        .
      </footer>
    </div>
  );
}
