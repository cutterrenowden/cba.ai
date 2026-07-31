/**
 * SYNTHETIC JIRA WORKSPACE AUTHORING.
 *
 * Every workspace in src/jira-workflow/workspaces is fictional and
 * hand-authored for evaluation. The builder below converts the compact
 * authored form into real Jira Cloud REST v3 issue JSON (ADF descriptions,
 * issuelinks, story-point custom fields) so the evaluation exercises the
 * production mapping code (@cba/integrations mapJiraIssue / flattenAdf)
 * on the same shapes a live Jira site returns.
 *
 * Labeling: every generated issue carries the label "synthetic-fixture" and
 * every workspace name starts with "SYNTHETIC — ". Nothing here is a real
 * customer backlog; none of this proves production Jira authentication or
 * API synchronization works.
 */
import type { ContextImport } from "@cba/contracts";

/** Bump when any workspace's content changes; recorded in run provenance. */
export const JIRA_FIXTURES_VERSION = "1.0.0";

export const SYNTHETIC_LABEL = "synthetic-fixture";

// Minimal structural copies of the Jira REST v3 shapes read by
// @cba/integrations (kept structurally identical so fixtures type-check
// against the real mapper without importing integration internals).
export interface JiraAdfNode {
  type?: string;
  text?: string;
  content?: JiraAdfNode[];
}

export interface JiraIssueLink {
  type?: { name?: string; inward?: string; outward?: string };
  inwardIssue?: { key?: string };
  outwardIssue?: { key?: string };
}

export interface JiraIssueFields {
  summary?: string;
  description?: JiraAdfNode | null;
  labels?: string[];
  status?: { name?: string };
  issuetype?: { name?: string };
  priority?: { name?: string };
  updated?: string;
  issuelinks?: JiraIssueLink[];
  parent?: { key?: string; fields?: { summary?: string } };
  [customField: string]: unknown;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: JiraIssueFields;
}

/** Compact authored form of one issue. */
export interface AuthoredIssue {
  /** Key suffix; full key becomes `${projectKey}-${key}`. */
  key: number;
  summary: string;
  /**
   * Description paragraphs (plain text; converted to ADF). Empty/absent
   * models the real-world one-line ticket.
   */
  body?: string[];
  labels?: string[];
  /** Story points; absent models unestimated work. */
  points?: number;
  priority?: "Highest" | "High" | "Medium" | "Low" | "Lowest";
  status?: string;
  issueType?: "Story" | "Task" | "Bug" | "Spike";
  /** Key suffixes of issues this one is blocked by. */
  blockedBy?: number[];
  /** Epic name; issues sharing an epic get the same synthetic parent. */
  epic?: string;
}

export interface AuthoredWorkspace {
  /** Stable fixture id, e.g. "payments-platform". */
  id: string;
  /** Which dataset the workspace belongs to. */
  set: "dev" | "regression" | "holdout";
  /** Human name; the builder prefixes "SYNTHETIC — ". */
  name: string;
  /** Jira project key, e.g. "PAY". */
  projectKey: string;
  /** What this workspace exists to stress. */
  challenge: string;
  issues: AuthoredIssue[];
  /** Company-context import (rates, capacity, policies) for the org. */
  context: ContextImport;
  /** The planning request the workspace is evaluated with. */
  request: {
    goal: string;
    constraints: {
      budgetUsd: number | null;
      deadlineWeeks: number | null;
      riskTolerance: "low" | "medium" | "high";
    };
  };
}

export interface BuiltWorkspace extends AuthoredWorkspace {
  displayName: string;
  jiraIssues: JiraIssue[];
}

function toAdf(paragraphs: string[]): JiraAdfNode {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

/**
 * Deterministic conversion of an authored workspace into Jira REST v3
 * issue JSON. IDs, updated timestamps, and epic parents are derived from
 * the content only — two runs produce byte-identical fixtures.
 */
export function buildWorkspace(authored: AuthoredWorkspace): BuiltWorkspace {
  const epicKeys = new Map<string, string>();
  let epicCounter = 9000;
  for (const issue of authored.issues) {
    if (issue.epic && !epicKeys.has(issue.epic)) {
      epicKeys.set(issue.epic, `${authored.projectKey}-${epicCounter++}`);
    }
  }

  const jiraIssues: JiraIssue[] = authored.issues.map((issue, index) => {
    const fullKey = `${authored.projectKey}-${issue.key}`;
    const links: JiraIssueLink[] = (issue.blockedBy ?? []).map((dep) => ({
      type: { name: "Blocks", inward: "is blocked by", outward: "blocks" },
      inwardIssue: { key: `${authored.projectKey}-${dep}` },
    }));

    const fields: JiraIssueFields = {
      summary: issue.summary,
      description: issue.body && issue.body.length > 0 ? toAdf(issue.body) : null,
      labels: [...(issue.labels ?? []), SYNTHETIC_LABEL],
      status: { name: issue.status ?? "To Do" },
      issuetype: { name: issue.issueType ?? "Story" },
      updated: "2026-07-20T09:00:00.000Z",
      issuelinks: links,
    };
    if (issue.priority) fields.priority = { name: issue.priority };
    if (issue.points !== undefined) fields.customfield_10016 = issue.points;
    if (issue.epic) {
      const epicKey = epicKeys.get(issue.epic)!;
      fields.parent = { key: epicKey, fields: { summary: issue.epic } };
    }

    return { id: String(100000 + index), key: fullKey, fields };
  });

  return {
    ...authored,
    displayName: `SYNTHETIC — ${authored.name}`,
    jiraIssues,
  };
}

/**
 * The same backlog rendered as pasted text, for the product's
 * backlogText path (LLM normalization + profiling). One line-block per
 * issue, formatted the way a team member would paste a tracker export.
 */
export function toBacklogText(workspace: BuiltWorkspace): string {
  const lines: string[] = [
    `${workspace.displayName} — backlog export (synthetic fixture)`,
    "",
  ];
  for (const issue of workspace.issues) {
    const fullKey = `${workspace.projectKey}-${issue.key}`;
    const bits: string[] = [`${fullKey}: ${issue.summary}`];
    if (issue.body && issue.body.length > 0) bits.push(issue.body.join(" "));
    const meta: string[] = [];
    if (issue.points !== undefined) meta.push(`${issue.points} points`);
    if (issue.priority) meta.push(`priority ${issue.priority}`);
    if (issue.labels && issue.labels.length > 0) meta.push(`labels: ${issue.labels.join(", ")}`);
    if (issue.blockedBy && issue.blockedBy.length > 0) {
      meta.push(`blocked by ${issue.blockedBy.map((d) => `${workspace.projectKey}-${d}`).join(", ")}`);
    }
    if (issue.epic) meta.push(`epic: ${issue.epic}`);
    if (meta.length > 0) bits.push(`(${meta.join("; ")})`);
    lines.push(bits.join(" — "));
  }
  return lines.join("\n");
}
