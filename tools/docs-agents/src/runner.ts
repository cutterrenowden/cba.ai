/**
 * Runs one specialist agent via the Cursor SDK and enforces file ownership:
 * any file the run touched outside the agent's `ownedPaths` allowlist is
 * reverted and reported as a violation.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { Agent, CursorAgentError } from "@cursor/sdk";

import type { AgentDefinition } from "./registry.js";
import { isOwned, ownedFiles, listMarkdownFiles } from "./markdown.js";
import { dataProviderOutput } from "./data-providers.js";

const promptsDir = join(dirname(fileURLToPath(import.meta.url)), "prompts");

export interface RunOutcome {
  agentId: string;
  /**
   * finished      - run completed (possibly with ownership violations reverted)
   * run-error     - the agent started but the run failed
   * startup-error - the run never started (auth/config/network)
   */
  status: "finished" | "run-error" | "startup-error";
  violations: string[];
  changedFiles: string[];
  summary?: string;
  error?: string;
}

function git(repoRoot: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" });
}

/** Dirty paths (staged, unstaged, untracked) as posix paths relative to root. */
function dirtyFiles(repoRoot: string): Map<string, "tracked" | "untracked"> {
  const result = new Map<string, "tracked" | "untracked">();
  for (const line of git(repoRoot, "status", "--porcelain").split("\n")) {
    if (!line.trim()) continue;
    const kind = line.startsWith("??") ? "untracked" : "tracked";
    let path = line.slice(3).trim();
    if (path.startsWith('"') && path.endsWith('"')) path = path.slice(1, -1);
    // Renames are shown as "old -> new"; the new path is what exists on disk.
    const arrow = path.indexOf(" -> ");
    if (arrow !== -1) path = path.slice(arrow + 4);
    result.set(path, kind);
  }
  return result;
}

async function composePrompt(agent: AgentDefinition, repoRoot: string): Promise<string> {
  const shared = readFileSync(join(promptsDir, "shared.md"), "utf8");
  const task = readFileSync(join(promptsDir, agent.promptFile), "utf8");
  const files = ownedFiles(agent, listMarkdownFiles(repoRoot));
  const today = new Date().toISOString().slice(0, 10);

  const parts = [
    shared,
    "---",
    task,
    "---",
    "# Run context",
    `- Agent id: ${agent.id}`,
    `- Today's date: ${today}`,
    `- Update frequency: ${agent.frequency}`,
    `- Owned files (the ONLY files you may edit): ${agent.ownedPaths.join(", ")}`,
    files.length > 0
      ? `- Owned files currently on disk: ${files.join(", ")}`
      : "- No owned files exist yet; create them within your owned paths.",
    agent.sources.length > 0
      ? `- Sources to consult:\n${agent.sources.map((s) => `  - ${s}`).join("\n")}`
      : "- No external sources are configured; only fix internally verifiable issues.",
  ];

  if (agent.dataProvider) {
    parts.push("---", await dataProviderOutput(agent.dataProvider));
  }

  return parts.join("\n\n");
}

export async function runAgent(
  agent: AgentDefinition,
  repoRoot: string,
  apiKey: string,
): Promise<RunOutcome> {
  const dirtyBefore = dirtyFiles(repoRoot);

  let resultStatus: string;
  let resultText: string | undefined;
  try {
    const result = await Agent.prompt(await composePrompt(agent, repoRoot), {
      apiKey,
      model: { id: agent.model },
      local: { cwd: repoRoot },
    });
    resultStatus = result.status;
    resultText = typeof result.result === "string" ? result.result : undefined;
  } catch (err) {
    if (err instanceof CursorAgentError) {
      return {
        agentId: agent.id,
        status: "startup-error",
        violations: [],
        changedFiles: [],
        error: `${err.message} (retryable: ${err.isRetryable})`,
      };
    }
    throw err;
  }

  // Ownership guard: revert anything the run touched outside the allowlist.
  const dirtyAfter = dirtyFiles(repoRoot);
  const violations: string[] = [];
  const changedFiles: string[] = [];
  for (const [path, kind] of dirtyAfter) {
    if (isOwned(path, agent.ownedPaths)) {
      // Owned files already dirty before the run may include the agent's edits
      // too; report them, since only humans and this agent touch these docs.
      changedFiles.push(path);
      continue;
    }
    // Only newly dirty files count as violations; pre-existing local changes
    // must not be reverted.
    if (dirtyBefore.has(path)) continue;
    violations.push(path);
    if (kind === "untracked") {
      rmSync(join(repoRoot, path), { recursive: true, force: true });
    } else {
      git(repoRoot, "checkout", "--", path);
    }
  }

  return {
    agentId: agent.id,
    status: resultStatus === "finished" ? "finished" : "run-error",
    violations,
    changedFiles,
    summary: resultText,
    error: resultStatus === "finished" ? undefined : `run ended with status "${resultStatus}"`,
  };
}
