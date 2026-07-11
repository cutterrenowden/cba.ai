/**
 * Pure mapping from a Jira issue to the normalized @cba/contracts
 * WorkItemInput shape that flows into the planning engine, plus the trimmed
 * raw payload we persist (data minimization: only the fields we mapped).
 */
import type { WorkItemInput } from "@cba/contracts";

import type { JiraAdfNode, JiraIssue, JiraIssueFields } from "./types";

/** Site-specific custom fields that commonly hold story points. */
const STORY_POINT_FIELDS = [
  "customfield_10016",
  "customfield_10026",
  "customfield_10028",
  "customfield_10004",
];

const PRIORITY_MAP: Record<string, WorkItemInput["priority"]> = {
  highest: "critical",
  high: "high",
  medium: "medium",
  low: "low",
  lowest: "low",
};

/** Lossy-but-safe plain-text flattening of Atlassian Document Format. */
export function flattenAdf(node: JiraAdfNode | null | undefined): string {
  if (!node) return "";
  const parts: string[] = [];
  const walk = (n: JiraAdfNode) => {
    if (n.text) parts.push(n.text);
    for (const child of n.content ?? []) walk(child);
    if (n.type === "paragraph" || n.type === "heading" || n.type === "listItem") parts.push("\n");
  };
  walk(node);
  return parts.join("").replace(/\n{2,}/g, "\n").trim();
}

function storyPoints(fields: JiraIssueFields): number | undefined {
  for (const field of STORY_POINT_FIELDS) {
    const value = fields[field];
    if (typeof value === "number" && value >= 0) return value;
  }
  return undefined;
}

/** Keys of issues this one depends on ("is blocked by" / "depends on" links). */
function dependencyKeys(fields: JiraIssueFields): string[] {
  const keys: string[] = [];
  for (const link of fields.issuelinks ?? []) {
    const inwardLabel = link.type?.inward?.toLowerCase() ?? "";
    if (link.inwardIssue?.key && (inwardLabel.includes("blocked by") || inwardLabel.includes("depends on"))) {
      keys.push(link.inwardIssue.key);
    }
  }
  return keys;
}

export function mapJiraIssue(issue: JiraIssue): WorkItemInput {
  const fields = issue.fields ?? {};
  const labels = fields.labels ?? [];
  const priorityName = fields.priority?.name?.toLowerCase();

  return {
    externalKey: issue.key,
    title: fields.summary?.trim() || issue.key,
    description: flattenAdf(fields.description),
    acceptanceCriteria: [],
    labels,
    dependencies: dependencyKeys(fields),
    blockers: [],
    storyPoints: storyPoints(fields),
    status: fields.status?.name,
    priority: priorityName ? PRIORITY_MAP[priorityName] : undefined,
    securitySensitivity: labels.some((label) => label.toLowerCase().includes("security"))
      ? "high"
      : "none",
    epic: fields.parent?.fields?.summary ?? fields.parent?.key,
    source: "github_jira",
  };
}

/** The trimmed raw payload persisted alongside the normalized item. */
export function trimJiraIssue(issue: JiraIssue): Record<string, unknown> {
  const fields = issue.fields ?? {};
  return {
    id: issue.id,
    key: issue.key,
    summary: fields.summary,
    status: fields.status?.name,
    issueType: fields.issuetype?.name,
    priority: fields.priority?.name,
    labels: fields.labels ?? [],
    updated: fields.updated,
    storyPoints: storyPoints(fields),
    dependencies: dependencyKeys(fields),
    parentKey: fields.parent?.key,
  };
}
