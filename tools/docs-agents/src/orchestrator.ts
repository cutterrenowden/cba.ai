/**
 * CLI entry point for the docs-agents system.
 *
 *   --list           show registered agents and exit
 *   --dry-run        show which agents would run, without running anything
 *   --all            run every agent regardless of due dates
 *   --only <ids>     run only these agents (comma-separated), regardless of due dates
 *
 * Default (no flags): run agents whose owned docs are due per their frontmatter.
 * Exit codes: 0 success, 1 startup failure (auth/config), 2 run failure or
 * ownership violations.
 */
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { registry, type AgentDefinition } from "./registry.js";
import { isDue, listMarkdownFiles, ownedFiles } from "./markdown.js";
import { runAgent, type RunOutcome } from "./runner.js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

function parseArgs(argv: string[]) {
  const flags = { list: false, dryRun: false, all: false, only: [] as string[] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--list") flags.list = true;
    else if (arg === "--dry-run") flags.dryRun = true;
    else if (arg === "--all") flags.all = true;
    else if (arg === "--only") {
      const value = argv[++i];
      if (!value) fail("--only requires a comma-separated list of agent ids");
      flags.only.push(...value.split(",").map((id) => id.trim()).filter(Boolean));
    } else fail(`Unknown argument: ${arg}`);
  }
  return flags;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function printAgent(agent: AgentDefinition) {
  console.log(`  ${agent.id}  (${agent.frequency}, model: ${agent.model})`);
  console.log(`    ${agent.description}`);
  console.log(`    owns: ${agent.ownedPaths.join(", ")}\n`);
}

function selectAgents(flags: ReturnType<typeof parseArgs>): AgentDefinition[] {
  if (flags.only.length > 0) {
    return flags.only.map((id) => {
      const agent = registry.find((a) => a.id === id);
      if (!agent) fail(`Unknown agent id "${id}". Known: ${registry.map((a) => a.id).join(", ")}`);
      return agent;
    });
  }
  if (flags.all) return registry;

  const allMarkdown = listMarkdownFiles(repoRoot);
  const today = new Date();
  return registry.filter((agent) => isDue(agent, repoRoot, allMarkdown, today));
}

function reportOutcome(outcome: RunOutcome) {
  console.log(`\n=== ${outcome.agentId}: ${outcome.status} ===`);
  if (outcome.changedFiles.length > 0) console.log(`  changed: ${outcome.changedFiles.join(", ")}`);
  else console.log("  changed: (none)");
  if (outcome.violations.length > 0) {
    console.log(`  REVERTED unauthorized edits: ${outcome.violations.join(", ")}`);
  }
  if (outcome.error) console.log(`  error: ${outcome.error}`);
  if (outcome.summary) console.log(`  agent summary:\n${outcome.summary.replace(/^/gm, "    ")}`);
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));

  if (flags.list) {
    console.log("Registered docs agents:\n");
    for (const agent of registry) printAgent(agent);
    return;
  }

  const selected = selectAgents(flags);
  if (selected.length === 0) {
    console.log("No agents are due. Use --all or --only <id> to force a run.");
    return;
  }

  if (flags.dryRun) {
    console.log("Would run:\n");
    const allMarkdown = listMarkdownFiles(repoRoot);
    for (const agent of selected) {
      printAgent(agent);
      const files = ownedFiles(agent, allMarkdown);
      console.log(`    files on disk: ${files.length > 0 ? files.join(", ") : "(none yet)"}\n`);
    }
    return;
  }

  const apiKey = process.env.CURSOR_API_KEY;
  if (!apiKey) fail("CURSOR_API_KEY is not set. Export it or pass it via the environment.");

  console.log(`Running ${selected.length} agent(s): ${selected.map((a) => a.id).join(", ")}`);

  const outcomes: RunOutcome[] = [];
  for (const agent of selected) {
    console.log(`\n--- running ${agent.id} ---`);
    outcomes.push(await runAgent(agent, repoRoot, apiKey));
    reportOutcome(outcomes[outcomes.length - 1]);
  }

  if (outcomes.some((o) => o.status === "startup-error")) process.exit(1);
  if (outcomes.some((o) => o.status === "run-error" || o.violations.length > 0)) process.exit(2);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
