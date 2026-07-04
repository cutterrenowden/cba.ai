import { DecisionSupportBanner } from "@cba/ui";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <DecisionSupportBanner />
      <div className="card">
        <h1 className="mb-2 text-2xl font-semibold">Sign in</h1>
        <p className="mb-4 text-sm text-slate-600">
          Authenticated client platform for intern-vs-AI cost-benefit decision
          support. Seeded users use password <code>password123</code>.
        </p>
        {params.error ? (
          <p className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
            Invalid email or password.
          </p>
        ) : null}
        <form action="/api/login" method="post" className="space-y-3">
          <div>
            <label htmlFor="email">Work email</label>
            <input
              className="input"
              id="email"
              name="email"
              type="email"
              defaultValue="manager@acme.test"
              required
            />
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <input
              className="input"
              id="password"
              name="password"
              type="password"
              defaultValue="password123"
              required
            />
          </div>
          <button className="btn w-full" type="submit">
            Sign in
          </button>
        </form>
        <div className="mt-4 text-xs text-slate-500">
          Roles: admin@acme.test, manager@acme.test, finance@acme.test,
          reviewer@acme.test
        </div>
      </div>
    </div>
  );
}
