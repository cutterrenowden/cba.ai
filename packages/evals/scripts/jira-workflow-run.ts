/**
 * Synthetic-Jira workflow evaluation — RUN step.
 *
 * Usage (from repo root):
 *   pnpm --filter @cba/evals run jira:run -- [--sets=dev,regression]
 *     [--workspaces=id1,id2] [--paths=jira,backlog] [--consistency=2]
 *     [--out=packages/evals/results/jira-workflow/<runId>]
 *
 * Requirements:
 *   DATABASE_URL          (docker compose up -d postgres)
 *   ANTHROPIC_API_KEY     only when --paths includes "backlog" (real model;
 *                         this script refuses to run that path mocked)
 *
 * What it does per workspace:
 *   1. fresh tenant → context import → fake-HTTP Jira connect+sync
 *   2. deterministic analysis (workItemSource) → approve → export (path A)
 *   3. rerun path A → service-level determinism diff
 *   4. optional real-LLM analysis (backlogText) (path B), optionally N×
 *      with cleared cache for rerun-consistency measurement
 *   5. objective checks vs expectations, evaluator packet, provenance
 */
import path from "node:path";

import { prisma } from "@cba/db";

import {
  buildEvaluatorPacket,
  createTenant,
  destroyTenant,
  diffAnalyses,
  prepareEnv,
  provenance,
  runBacklogPath,
  runJiraPath,
  runObjectiveChecks,
  writeJson,
  writeText,
  type PathResult,
} from "./jira-workflow-lib";
import { allWorkspaces } from "../src/jira-workflow/index";
import { WORKSPACE_EXPECTATIONS } from "../src/jira-workflow/expectations";

interface Args {
  sets: string[];
  workspaces: string[] | null;
  paths: Array<"jira" | "backlog">;
  consistency: number;
  out: string | null;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { sets: ["dev", "regression"], workspaces: null, paths: ["jira", "backlog"], consistency: 1, out: null };
  for (const arg of argv) {
    if (arg.startsWith("--sets=")) args.sets = arg.slice(7).split(",").filter(Boolean);
    else if (arg.startsWith("--workspaces=")) args.workspaces = arg.slice(13).split(",").filter(Boolean);
    else if (arg.startsWith("--paths=")) args.paths = arg.slice(8).split(",").filter(Boolean) as Args["paths"];
    else if (arg.startsWith("--consistency=")) args.consistency = Math.max(1, Number(arg.slice(14)) || 1);
    else if (arg.startsWith("--out=")) args.out = arg.slice(6);
    else if (arg !== "--") throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const wantBacklog = args.paths.includes("backlog");
  const env = prepareEnv(wantBacklog);

  const runId = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = args.out ?? path.join("results", "jira-workflow", runId);

  const selected = allWorkspaces().filter((workspace) => {
    if (args.workspaces) return args.workspaces.includes(workspace.id);
    return args.sets.includes(workspace.set);
  });
  if (selected.length === 0) throw new Error("No workspaces selected.");

  console.log(`[run] ${selected.length} workspaces → ${outDir}`);
  console.log(`[run] paths: ${args.paths.join(", ")}; model: ${env.llmModel ?? "(deterministic only)"}`);

  const summary: Record<string, unknown>[] = [];

  for (const workspace of selected) {
    const expectation = WORKSPACE_EXPECTATIONS.find((e) => e.workspaceId === workspace.id)!;
    const workspaceDir = path.join(outDir, workspace.id);
    console.log(`\n[${workspace.id}] (${workspace.set}) ${workspace.displayName}`);

    const tenant = await createTenant(workspace.id);
    let jira: PathResult | null = null;
    let backlog: PathResult | null = null;
    const consistencyDiffs: Array<{ run: number; differences: string[] }> = [];
    let failure: string | null = null;

    try {
      const { importCompanyContext } = await import("@cba/api");
      await importCompanyContext(tenant.admin, workspace.context);

      if (args.paths.includes("jira")) {
        jira = await runJiraPath(tenant, workspace, env.pricing);
        console.log(
          `  [jira] status=${jira.analysis.status} candidates=${jira.analysis.scenarioSet.candidates.length} ` +
            `rejected=${jira.analysis.scenarioSet.rejected.length} recommended=${jira.analysis.scenarioSet.recommendedPlanId ?? "none"} ` +
            `clarifications=${jira.analysis.clarifications.length} ${jira.durationMs}ms`,
        );
        writeJson(workspaceDir, "jira-analysis.json", jira.analysis);
        writeJson(workspaceDir, "jira-packets.json", jira.packets);
        if (jira.reportMarkdown) writeText(workspaceDir, "jira-report.md", jira.reportMarkdown);

        // Service-level determinism: identical request, same tenant.
        const { createPlanningAnalysis } = await import("@cba/api");
        const rerun = await createPlanningAnalysis(
          tenant.admin,
          {
            goal: workspace.request.goal,
            workItemSource: { provider: "jira" },
            constraints: workspace.request.constraints,
          },
          { pricing: env.pricing },
        );
        const determinismDiff = diffAnalyses(jira.analysis, rerun);
        writeJson(workspaceDir, "jira-determinism.json", {
          identical: determinismDiff.length === 0,
          differingSections: determinismDiff,
        });
        console.log(`  [jira] deterministic rerun: ${determinismDiff.length === 0 ? "identical" : `DIFFERS (${determinismDiff.join(",")})`}`);
      }

      if (wantBacklog && env.llmClient) {
        backlog = await runBacklogPath(tenant, workspace, env.pricing, env.llmClient);
        const usage = backlog.llmUsage;
        const tokens = usage.reduce((total, u) => total + u.inputTokens + u.outputTokens, 0);
        console.log(
          `  [backlog] status=${backlog.analysis.status} items→packets=${backlog.packets.length} ` +
            `llmCalls=${usage.length} tokens=${tokens} recommended=${backlog.analysis.scenarioSet.recommendedPlanId ?? "none"} ${backlog.durationMs}ms`,
        );
        writeJson(workspaceDir, "backlog-analysis.json", backlog.analysis);
        writeJson(workspaceDir, "backlog-packets.json", backlog.packets);
        writeJson(workspaceDir, "backlog-usage.json", backlog.llmUsage);
        if (backlog.reportMarkdown) writeText(workspaceDir, "backlog-report.md", backlog.reportMarkdown);

        // Rerun consistency: fresh tenants so neither the LLM cache nor
        // tenant state can leak between measurements.
        for (let run = 2; run <= args.consistency; run++) {
          const rerunTenant = await createTenant(`${workspace.id}-c${run}`);
          try {
            const { importCompanyContext: importAgain } = await import("@cba/api");
            await importAgain(rerunTenant.admin, workspace.context);
            const again = await runBacklogPath(rerunTenant, workspace, env.pricing, env.llmClient);
            writeJson(workspaceDir, `backlog-analysis-run${run}.json`, again.analysis);
            writeJson(workspaceDir, `backlog-packets-run${run}.json`, again.packets);
            const differences = diffAnalyses(backlog.analysis, again.analysis);
            consistencyDiffs.push({ run, differences });
            console.log(`  [backlog] consistency run ${run}: ${differences.length === 0 ? "identical" : `differs in ${differences.join(",")}`}`);
          } finally {
            await destroyTenant(rerunTenant.companyId);
          }
        }
      }

      const checks = runObjectiveChecks({ workspace, expectation, jira, backlog });
      const failed = checks.filter((c) => !c.passed);
      writeJson(workspaceDir, "checks.json", checks);
      console.log(`  [checks] ${checks.length - failed.length}/${checks.length} passed${failed.length ? ` — failing: ${failed.map((f) => f.id).join("; ")}` : ""}`);

      const packetSource = jira ?? backlog;
      if (packetSource) {
        writeText(workspaceDir, "evaluator-packet.md", buildEvaluatorPacket({ workspace, result: packetSource }));
      }
      if (backlog) {
        writeText(workspaceDir, "evaluator-packet-backlog.md", buildEvaluatorPacket({ workspace, result: backlog }));
      }

      summary.push({
        workspaceId: workspace.id,
        set: workspace.set,
        jira: jira
          ? {
              status: jira.analysis.status,
              candidates: jira.analysis.scenarioSet.candidates.length,
              rejected: jira.analysis.scenarioSet.rejected.length,
              recommended: jira.analysis.scenarioSet.recommendedPlanId,
              clarifications: jira.analysis.clarifications.length,
              confidence: jira.analysis.confidence,
              durationMs: jira.durationMs,
            }
          : null,
        backlog: backlog
          ? {
              status: backlog.analysis.status,
              packets: backlog.packets.length,
              recommended: backlog.analysis.scenarioSet.recommendedPlanId,
              clarifications: backlog.analysis.clarifications.length,
              confidence: backlog.analysis.confidence,
              llmCalls: backlog.llmUsage.length,
              llmTokens: backlog.llmUsage.reduce((total, u) => total + u.inputTokens + u.outputTokens, 0),
              llmCostUsd: Number(backlog.llmUsage.reduce((total, u) => total + u.costUsd, 0).toFixed(4)),
              durationMs: backlog.durationMs,
            }
          : null,
        consistency: consistencyDiffs,
        checks: { passed: checks.filter((c) => c.passed).length, total: checks.length, failing: failed.map((f) => f.id) },
      });
    } catch (error) {
      failure = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      console.error(`  [FAILED] ${failure}`);
      writeJson(workspaceDir, "failure.json", { failure, stack: error instanceof Error ? error.stack : null });
      summary.push({ workspaceId: workspace.id, set: workspace.set, failure });
    } finally {
      await destroyTenant(tenant.companyId);
    }
  }

  writeJson(outDir, "summary.json", { runId, args, provenance: provenance(env), workspaces: summary });
  console.log(`\n[run] complete → ${path.join(outDir, "summary.json")}`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
