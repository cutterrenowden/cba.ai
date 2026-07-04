import { prisma } from "@cba/db";
import { DecisionSupportBanner } from "@cba/ui";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export default async function PromptsPage() {
  const user = await requireUser();
  const prompts = await prisma.promptVersion.findMany({
    where: { companyId: user.companyId },
    orderBy: [{ agentName: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AppShell user={user}>
      <DecisionSupportBanner />
      <h1 className="mb-4 text-2xl font-semibold">Prompt versions</h1>
      <p className="mb-4 text-sm text-slate-600">
        MVP agents are mock implementations. Prompt versions are stored for
        future LLM providers and evaluation runs.
      </p>
      <div className="space-y-3">
        {prompts.map((prompt) => (
          <div key={prompt.id} className="card">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <strong>{prompt.agentName}</strong>
              <span>
                {prompt.version} · {prompt.active ? "active" : "inactive"}
              </span>
            </div>
            <pre className="overflow-auto rounded-md bg-slate-50 p-3 text-xs">
              {prompt.template}
            </pre>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
