/**
 * Synthetic-Jira workflow evaluation — REPORT step.
 *
 * Aggregates a run directory (summary.json + any reviews-*.json) into one
 * human-readable RESULTS.md next to them. Pure formatting; no model, no DB.
 *
 * Usage:
 *   pnpm --filter @cba/evals run jira:report -- --run=results/jira-workflow/<runId>
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { writeText } from "./jira-workflow-lib";

function parseRun(argv: string[]): string {
  for (const arg of argv) if (arg.startsWith("--run=")) return arg.slice(6);
  throw new Error("--run=<run dir> is required");
}

interface WorkspaceSummary {
  workspaceId: string;
  set: string;
  failure?: string;
  jira?: {
    status: string;
    candidates: number;
    rejected: number;
    recommended: string | null;
    clarifications: number;
    confidence: number;
    durationMs: number;
  } | null;
  backlog?: {
    status: string;
    packets: number;
    recommended: string | null;
    clarifications: number;
    confidence: number;
    llmCalls: number;
    llmTokens: number;
    llmCostUsd: number;
    durationMs: number;
  } | null;
  consistency?: Array<{ run: number; differences: string[] }>;
  checks?: { passed: number; total: number; failing: string[] };
}

function main() {
  const runDir = parseRun(process.argv.slice(2));
  const summary = JSON.parse(readFileSync(path.join(runDir, "summary.json"), "utf8")) as {
    runId: string;
    provenance: Record<string, unknown>;
    workspaces: WorkspaceSummary[];
  };

  const reviewFiles = readdirSync(runDir).filter((f) => f.startsWith("reviews-") && f.endsWith(".json"));
  const reviewSets = reviewFiles.map((f) => ({
    file: f,
    data: JSON.parse(readFileSync(path.join(runDir, f), "utf8")) as {
      tag: string;
      packet: string;
      model: string;
      workspaces: Array<{
        workspaceId: string;
        vpVerdict: string;
        emVerdict: string;
        blockers: number;
        majors: number;
        actions: string[];
        disagreements: string[];
      }>;
    },
  }));

  const lines: string[] = [];
  lines.push(`# Synthetic-Jira workflow results — run ${summary.runId}`);
  lines.push("");
  lines.push(
    "All workspaces are synthetic fixtures and all reviewers are simulated. " +
      "Nothing here establishes production Jira integration quality, real customer validation, or real-world forecasting accuracy.",
  );
  lines.push("");
  lines.push("## Provenance");
  lines.push("");
  for (const [key, value] of Object.entries(summary.provenance)) {
    if (key === "disclaimer") continue;
    lines.push(`- ${key}: ${String(value)}`);
  }
  lines.push("");
  lines.push("## Pipeline runs");
  lines.push("");
  lines.push("| Workspace | Set | Jira path | Backlog (LLM) path | Objective checks | Rerun consistency |");
  lines.push("|---|---|---|---|---|---|");
  for (const workspace of summary.workspaces) {
    if (workspace.failure) {
      lines.push(`| ${workspace.workspaceId} | ${workspace.set} | FAILED: ${workspace.failure} | — | — | — |`);
      continue;
    }
    const jira = workspace.jira
      ? `${workspace.jira.status}; rec ${workspace.jira.recommended ?? "none"}; ${workspace.jira.candidates}c/${workspace.jira.rejected}r; ${workspace.jira.clarifications}q`
      : "—";
    const backlog = workspace.backlog
      ? `${workspace.backlog.status}; rec ${workspace.backlog.recommended ?? "none"}; ${workspace.backlog.packets}p; ${workspace.backlog.llmCalls} calls/${workspace.backlog.llmTokens}tok`
      : "—";
    const checks = workspace.checks
      ? `${workspace.checks.passed}/${workspace.checks.total}${workspace.checks.failing.length ? ` (failing: ${workspace.checks.failing.join("; ")})` : ""}`
      : "—";
    const consistency =
      workspace.consistency && workspace.consistency.length > 0
        ? workspace.consistency.map((c) => (c.differences.length === 0 ? `run${c.run}: identical` : `run${c.run}: ${c.differences.join(",")}`)).join("; ")
        : "n/a";
    lines.push(`| ${workspace.workspaceId} | ${workspace.set} | ${jira} | ${backlog} | ${checks} | ${consistency} |`);
  }
  lines.push("");

  for (const { file, data } of reviewSets) {
    lines.push(`## Simulated reviews — ${file.replace("reviews-", "").replace(".json", "")} (model ${data.model})`);
    lines.push("");
    lines.push("| Workspace | VP verdict | EM verdict | Blockers | Majors | Disagreements |");
    lines.push("|---|---|---|---|---|---|");
    for (const workspace of data.workspaces) {
      lines.push(
        `| ${workspace.workspaceId} | ${workspace.vpVerdict} | ${workspace.emVerdict} | ${workspace.blockers} | ${workspace.majors} | ${workspace.disagreements.length} |`,
      );
    }
    lines.push("");
    lines.push("Highest-confidence actions across workspaces:");
    lines.push("");
    for (const workspace of data.workspaces) {
      for (const action of workspace.actions) lines.push(`- [${workspace.workspaceId}] ${action}`);
    }
    lines.push("");
  }

  writeText(runDir, "RESULTS.md", lines.join("\n"));
  console.log(`[report] → ${path.join(runDir, "RESULTS.md")}`);
}

main();
