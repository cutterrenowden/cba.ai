// Drive the REAL planning API over the seeded Meridian data and print what
// the engine produces - the same functions the HTTP routes wrap.
import { prisma } from "@cba/db";
import { createPlanningAnalysis, recomputePlanningAnalysis } from "@cba/api";

function summarize(tag: string, resp: any) {
  const set = resp.scenarioSet;
  const rec = set?.candidates?.find((c: any) => c.planId === set.recommendedPlanId) ?? set?.candidates?.[0];
  console.log(`\n=== ${tag} === status=${resp.status} candidates=${set?.candidates?.length ?? 0} recommended=${set?.recommendedPlanId}`);
  for (const c of set?.candidates ?? []) {
    console.log(
      `  ${c.planId === set.recommendedPlanId ? "*" : " "} ${c.planId} | cost $${Math.round(c.cost?.total?.expected ?? 0).toLocaleString()} | ` +
      `${c.durationWeeks?.expected ?? "?"}w | ai items ${c.aiPacketCount ?? "?"} | ${JSON.stringify(c.badges ?? [])}`,
    );
  }
  if (resp.warnings?.length) console.log("  warnings:", resp.warnings.slice(0, 3));
  return resp;
}

async function main() {
  const user = await prisma.user.findFirst({ where: { email: "manager@meridian.test" } });
  if (!user) throw new Error("manager@meridian.test not found - reseed");
  const sessionUser = { id: user.id, companyId: user.companyId, role: user.role as any, email: user.email };

  // Mimic the demo Connect Jira step (the UI flow flips this the same way).
  await prisma.integrationConnection.updateMany({
    where: { companyId: user.companyId, provider: "jira" },
    data: { status: "connected" },
  });

  const keys = Array.from({ length: 24 }, (_, i) => `MER-${i + 1}`);
  const created = await createPlanningAnalysis(sessionUser as any, {
    title: "Q4 Platform Modernization",
    goal: "Q4 Platform Modernization: retire the legacy monolith before the holiday freeze without destabilizing checkout.",
    workItemSource: { provider: "jira", externalKeys: keys },
    constraints: { budgetUsd: 90_000, deadlineWeeks: 22, riskTolerance: "low" },
  } as any);
  summarize("DEFAULT ($90k)", created);

  const recomputed = await recomputePlanningAnalysis(sessionUser as any, created.id, {
    budgetUsd: 55_000,
  } as any);
  summarize("RECOMPUTED ($55k)", recomputed);
  await prisma.$disconnect();
}
main().catch((e) => { console.error("FAILED:", e.message ?? e); process.exit(1); });
