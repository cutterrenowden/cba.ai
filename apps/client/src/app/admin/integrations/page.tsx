import { prisma } from "@cba/db";
import { getProvider, type IntegrationProviderId } from "@cba/integrations";
import { DecisionSupportBanner } from "@cba/ui";
import {
  connectIntegrationAction,
  disconnectIntegrationAction,
} from "@/app/actions";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function IntegrationsPage() {
  const user = await requireUser();
  const connections = await prisma.integrationConnection.findMany({
    where: { companyId: user.companyId },
    orderBy: { provider: "asc" },
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Integrations</h1>
      <p className="mb-4 text-sm text-slate-600">
        All integrations are optional, permissioned, logged, and revocable.
        MVP uses mock providers; manual assumptions remain the fallback.
      </p>
      <div className="space-y-4">
        {connections.map((connection) => {
          const provider = getProvider(connection.provider as IntegrationProviderId);
          return (
            <div key={connection.id} className="card">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{provider.meta.name}</h2>
                  <p className="text-sm text-slate-600">{provider.meta.description}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs uppercase">
                  {connection.status}
                </span>
              </div>
              <dl className="mb-3 grid gap-2 text-sm md:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Scopes</dt>
                  <dd>{(connection.scopes as string[]).join(", ") || provider.meta.defaultScopes.join(", ")}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Data categories</dt>
                  <dd>{(connection.dataCategories as string[]).join(", ") || provider.meta.dataCategories.join(", ")}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Last sync</dt>
                  <dd>{connection.lastSyncAt?.toISOString() ?? "never"}</dd>
                </div>
              </dl>
              <p className="mb-3 rounded-md bg-amber-50 p-2 text-xs text-amber-900">
                {provider.meta.privacyWarning}
              </p>
              {connection.provider === "slack" && connection.status !== "connected" ? (
                <form action={connectIntegrationAction} className="mb-2 grid gap-2 md:grid-cols-3">
                  <input type="hidden" name="provider" value={connection.provider} />
                  <input className="input" name="botToken" placeholder="Bot token (mock)" defaultValue="xoxb-mock" />
                  <input className="input" name="channel" placeholder="#channel" defaultValue="#cba-alerts" />
                  <button className="btn" type="submit">
                    Connect Slack
                  </button>
                </form>
              ) : connection.status !== "connected" ? (
                <form action={connectIntegrationAction}>
                  <input type="hidden" name="provider" value={connection.provider} />
                  <button className="btn" type="submit">
                    Connect (mock)
                  </button>
                </form>
              ) : (
                <form action={disconnectIntegrationAction}>
                  <input type="hidden" name="provider" value={connection.provider} />
                  <button className="btn-secondary" type="submit">
                    Disconnect
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
