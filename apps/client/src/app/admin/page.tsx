import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function AdminPage() {
  const user = await requireUser();
  const settings = await prisma.adminSettings.findUnique({
    where: { companyId: user.companyId },
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Admin</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Link className="card hover:border-blue-300" href="/admin/integrations">
          <h2 className="font-semibold">Integrations</h2>
          <p className="text-sm text-slate-600">
            Optional, permissioned, logged, revocable connectors.
          </p>
        </Link>
        <Link className="card hover:border-blue-300" href="/admin/policies">
          <h2 className="font-semibold">Policies</h2>
          <p className="text-sm text-slate-600">
            Review thresholds, retention, and scoring policy.
          </p>
        </Link>
        <Link className="card hover:border-blue-300" href="/admin/prompts">
          <h2 className="font-semibold">Prompt versions</h2>
          <p className="text-sm text-slate-600">
            Versioned agent prompts for mock and future LLM providers.
          </p>
        </Link>
      </div>
      <div className="card mt-4">
        <h2 className="mb-2 font-semibold">Current settings snapshot</h2>
        <pre className="overflow-auto rounded-md bg-slate-50 p-3 text-xs">
          {JSON.stringify(settings, null, 2)}
        </pre>
      </div>
    </AppShell>
  );
}
