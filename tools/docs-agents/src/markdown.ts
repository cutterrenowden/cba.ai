/** Helpers for glob ownership matching and managed-doc frontmatter. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { AgentDefinition, UpdateFrequency } from "./registry.js";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", ".next"]);

/** Convert a simple glob (`*`, `**`) into an anchored regex on posix paths. */
export function globToRegex(glob: string): RegExp {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "\u0001")
    .replace(/\*\*/g, "\u0002")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0001/g, "(?:.*/)?")
    .replace(/\u0002/g, ".*");
  return new RegExp(`^${escaped}$`);
}

export function isOwned(relPath: string, ownedPaths: string[]): boolean {
  const posix = relPath.replace(/\\/g, "/");
  return ownedPaths.some((glob) => globToRegex(glob).test(posix));
}

/** All markdown files in the repo (posix paths relative to root). */
export function listMarkdownFiles(repoRoot: string, dir = ""): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(join(repoRoot, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...listMarkdownFiles(repoRoot, rel));
    } else if (entry.name.toLowerCase().endsWith(".md")) {
      files.push(rel);
    }
  }
  return files;
}

export function ownedFiles(agent: AgentDefinition, allMarkdownFiles: string[]): string[] {
  return allMarkdownFiles.filter((file) => isOwned(file, agent.ownedPaths));
}

/** Parse `last_updated: YYYY-MM-DD` from a doc's YAML frontmatter, if present. */
export function readLastUpdated(repoRoot: string, relPath: string): string | undefined {
  const content = readFileSync(join(repoRoot, relPath), "utf8");
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return undefined;
  return frontmatter[1].match(/^last_updated:\s*(\d{4}-\d{2}-\d{2})\s*$/m)?.[1];
}

const FREQUENCY_DAYS: Record<UpdateFrequency, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
};

/**
 * An agent is due when any owned file is missing frontmatter (never seeded)
 * or its `last_updated` is at least one frequency interval in the past.
 * Agents whose globs match no files yet are also due, so they can seed docs.
 */
export function isDue(agent: AgentDefinition, repoRoot: string, allMarkdownFiles: string[], today: Date): boolean {
  const files = ownedFiles(agent, allMarkdownFiles);
  if (files.length === 0) return true;

  const intervalMs = FREQUENCY_DAYS[agent.frequency] * 24 * 60 * 60 * 1000;
  return files.some((file) => {
    const lastUpdated = readLastUpdated(repoRoot, file);
    if (!lastUpdated) return true;
    return today.getTime() - new Date(lastUpdated).getTime() >= intervalMs;
  });
}
