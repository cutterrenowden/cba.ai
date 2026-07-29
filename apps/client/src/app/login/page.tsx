import Link from "next/link";

/**
 * Branded sign-in. First screen most users ever see, so it carries the
 * black/gold identity and a one-line value statement instead of internal
 * jargon. Form markup (action, field names) is unchanged; the login route
 * and rate limiting behave exactly as before.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const isProduction = process.env.NODE_ENV === "production";
  return (
    <div className="flex min-h-screen flex-col bg-black px-4 text-on-surface">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <p className="text-center font-display text-3xl tracking-wide text-white">
          ARCHITECT
        </p>
        <p className="mt-2 text-center font-plan-sans text-body-sm text-on-surface-variant">
          Turn your backlog into ranked staffing scenarios with cost and
          timeline ranges you can defend.
        </p>

        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface p-stack-md">
          <h1 className="mb-stack-sm font-display text-headline-md text-white">
            Sign in
          </h1>
          {params.error ? (
            <p className="mb-3 rounded-plan border border-rose/60 bg-rose/10 p-2 font-plan-sans text-body-sm text-rose">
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
                className="w-full rounded-plan border border-outline-variant bg-black px-3 py-2 font-plan-sans text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                id="email"
                name="email"
                type="email"
                defaultValue={isProduction ? undefined : "manager@acme.test"}
                required
              />
            </div>
            <div>
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <label
                  htmlFor="password"
                  className="block font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="rounded-plan font-plan-sans text-xs text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                className="w-full rounded-plan border border-outline-variant bg-black px-3 py-2 font-plan-sans text-body-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                id="password"
                name="password"
                type="password"
                defaultValue={isProduction ? undefined : "password123"}
                required
              />
            </div>
            <button
              className="w-full rounded-plan bg-gold px-6 py-2 font-plan-sans text-label-caps font-bold uppercase tracking-widest text-black transition-colors hover:bg-white"
              type="submit"
            >
              Sign in
            </button>
          </form>
          {!isProduction ? (
            <p className="mt-4 font-plan-sans text-xs text-on-surface-variant/70">
              Local demo accounts (password <code>password123</code>):
              admin@acme.test, manager@acme.test, finance@acme.test,
              reviewer@acme.test
            </p>
          ) : null}
        </div>
      </div>
      <footer className="mx-auto w-full max-w-md pb-4 text-center font-plan-sans text-xs text-on-surface-variant">
        ARCHITECT provides planning analysis, not legal, financial, tax, or
        employment advice.{" "}
        <Link
          href="/legal"
          className="text-gold underline-offset-4 hover:underline"
        >
          Legal notice
        </Link>
        .
      </footer>
    </div>
  );
}
