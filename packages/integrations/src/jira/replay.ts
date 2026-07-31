/**
 * Historical replay for Jira issues: reconstruct what an issue said at a past
 * planning cutoff by walking its Atlassian changelog backward from the
 * current state. Pure and fixture-driven - no network, no persistence.
 *
 * WHAT THIS DOES NOT PROVE (real replay still requires all of these):
 * - Real Atlassian changelog retention/availability limits: changelogs are
 *   paginated, can be truncated for very old issues, and are lost on
 *   cross-site migrations. This module assumes a complete changelog.
 * - Deleted issues leave no tombstone in Jira search results, so an issue
 *   that existed at the cutoff but was deleted afterward is invisible to
 *   replay. Reconstruction can only under-count past scope.
 * - Worklog and resolution history are not captured here, so actual effort
 *   spent ("actuals") cannot be reconstructed from this surface.
 * - NO claim of validated real-Jira replay is made. Every input in this
 *   module is a synthetic fixture; validation against a live Jira site with
 *   real changelog payloads is future work.
 */
import type { JiraAdfNode, JiraIssue, JiraIssueFields, JiraIssueLink } from "./types";
import { STORY_POINT_FIELDS } from "./map";

/** One field transition inside a changelog history entry (Atlassian shape). */
export interface JiraChangelogItem {
  /** Display name, e.g. "summary", "status", "Story Points", "Link". */
  field?: string;
  /** Stable id, e.g. "summary", "customfield_10016". Absent for links. */
  fieldId?: string;
  from?: string | null;
  fromString?: string | null;
  to?: string | null;
  toString?: string | null;
}

/** One changelog history entry: a set of transitions effective at `created`. */
export interface JiraChangelogHistory {
  created: string;
  items: JiraChangelogItem[];
}

/**
 * A Jira issue as returned by search with `expand=changelog`: current fields
 * plus the full mutation history. `created` is hoisted to the issue level in
 * this contract (real Jira also carries it as `fields.created`; the sync that
 * feeds replay must request it).
 */
export interface JiraChangelogIssue extends JiraIssue {
  /** ISO timestamp the issue was created. */
  created: string;
  changelog: { histories: JiraChangelogHistory[] };
}

/** A changelog cannot be inverted for the mapped surface. Not retryable. */
export class JiraReplayError extends Error {
  constructor(issueKey: string, detail: string) {
    super(`Cannot replay ${issueKey}: ${detail}`);
    this.name = "JiraReplayError";
  }
}

/** Changelog field names whose changes affect fields mapJiraIssue reads via
 * `fields.parent`, but which this replay cannot invert (the changelog does
 * not carry enough to rebuild the parent object). Fails loud, never silent. */
const UNINVERTIBLE_MAPPED_FIELDS = new Set([
  "parent",
  "Parent",
  "Parent Link",
  "Epic Link",
  "IssueParentAssociation",
]);

/** Story-points display names used when a site omits `fieldId` in changelogs. */
const STORY_POINT_FIELD_NAMES = new Set(["Story Points", "Story point estimate"]);

/**
 * Reads a changelog item property defensively. `toString` is a real Atlassian
 * property name, but on a plain JS object an absent own `toString` resolves to
 * `Object.prototype.toString` (a function) - so we only accept own string
 * values and treat null/absent as undefined. Non-string junk fails loud.
 */
function itemString(
  item: JiraChangelogItem,
  prop: "from" | "fromString" | "to" | "toString",
  issueKey: string,
): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(item, prop)) return undefined;
  const value = (item as unknown as Record<string, unknown>)[prop];
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new JiraReplayError(issueKey, `changelog item property "${prop}" is not a string`);
  }
  return value;
}

function parseIso(value: string, issueKey: string, what: string): number {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) {
    throw new JiraReplayError(issueKey, `${what} "${value}" is not a parseable timestamp`);
  }
  return ms;
}

/** Wraps changelog plain text back into the minimal ADF mapJiraIssue reads. */
function textToAdf(text: string): JiraAdfNode {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

/** True when a link description denotes a dependency mapJiraIssue extracts. */
function isDependencyPhrase(description: string): boolean {
  const lower = description.toLowerCase();
  return lower.includes("blocked by") || lower.includes("depends on");
}

/** Undoes one changelog item in place on `fields`. Called newest-first. */
function undoItem(fields: JiraIssueFields, item: JiraChangelogItem, issueKey: string): void {
  const name = item.field ?? "";
  const fieldId = item.fieldId;
  const fromString = itemString(item, "fromString", issueKey);

  if (fieldId === "summary" || name === "summary") {
    if (fromString === undefined) delete fields.summary;
    else fields.summary = fromString;
    return;
  }

  if (fieldId === "description" || name === "description") {
    // Changelogs carry plain text; re-wrap it as a one-paragraph ADF doc so
    // the reconstructed issue keeps the exact shape mapJiraIssue consumes.
    fields.description = fromString ? textToAdf(fromString) : null;
    return;
  }

  if (fieldId === "labels" || name === "labels") {
    // Jira encodes label sets as space-separated strings (labels never
    // contain spaces).
    fields.labels = fromString && fromString.trim() ? fromString.trim().split(/\s+/) : [];
    return;
  }

  if (fieldId === "status" || name === "status") {
    if (fromString === undefined) {
      throw new JiraReplayError(issueKey, "status changelog item has no fromString");
    }
    fields.status = { name: fromString };
    return;
  }

  if (fieldId === "priority" || name === "priority") {
    if (fromString === undefined) delete fields.priority;
    else fields.priority = { name: fromString };
    return;
  }

  if (fieldId !== undefined && STORY_POINT_FIELDS.includes(fieldId)) {
    if (fromString === undefined || fromString === "") {
      delete fields[fieldId];
      return;
    }
    const points = Number(fromString);
    if (!Number.isFinite(points)) {
      throw new JiraReplayError(
        issueKey,
        `story-points changelog item for ${fieldId} has unparseable fromString "${fromString}"`,
      );
    }
    fields[fieldId] = points;
    return;
  }
  if (STORY_POINT_FIELD_NAMES.has(name)) {
    throw new JiraReplayError(
      issueKey,
      `story-points changelog item "${name}" lacks a known fieldId; cannot target the mapped custom field`,
    );
  }

  if (name === "Link" || fieldId === "issuelinks") {
    undoLinkItem(fields, item, issueKey);
    return;
  }

  if (UNINVERTIBLE_MAPPED_FIELDS.has(name) || (fieldId !== undefined && UNINVERTIBLE_MAPPED_FIELDS.has(fieldId))) {
    throw new JiraReplayError(
      issueKey,
      `changelog changes mapped field "${name || fieldId}" which replay cannot invert`,
    );
  }

  // Any other field (assignee, Rank, Sprint, resolution, ...) is outside the
  // surface mapJiraIssue reads, so its current value is irrelevant at every
  // cutoff and the item is safely ignored.
}

/**
 * Undoes a Link changelog item. Only dependency links ("is blocked by" /
 * "depends on") are observable through mapJiraIssue, so those invert fully
 * and loudly; other link directions are ignored (invisible to the mapper).
 */
function undoLinkItem(fields: JiraIssueFields, item: JiraChangelogItem, issueKey: string): void {
  const toKey = itemString(item, "to", issueKey);
  const fromKey = itemString(item, "from", issueKey);

  if (toKey !== undefined) {
    // A link was added at this instant; undo by removing it.
    const description = itemString(item, "toString", issueKey);
    if (description === undefined) {
      throw new JiraReplayError(issueKey, `Link changelog item adding ${toKey} has no toString`);
    }
    if (!isDependencyPhrase(description)) return; // not on the mapped surface
    const links = fields.issuelinks ?? [];
    const index = links.findIndex((link) => link.inwardIssue?.key === toKey);
    if (index === -1) {
      throw new JiraReplayError(
        issueKey,
        `changelog says a dependency link to ${toKey} was added, but no such link exists to remove`,
      );
    }
    links.splice(index, 1);
    return;
  }

  if (fromKey !== undefined) {
    // A link was removed at this instant; undo by re-adding it.
    const description = itemString(item, "fromString", issueKey);
    if (description === undefined) {
      throw new JiraReplayError(issueKey, `Link changelog item removing ${fromKey} has no fromString`);
    }
    if (!isDependencyPhrase(description)) return; // not on the mapped surface
    const inward = description.toLowerCase().includes("depends on") ? "depends on" : "is blocked by";
    const link: JiraIssueLink = {
      type: { name: "Blocks", inward, outward: "blocks" },
      inwardIssue: { key: fromKey },
    };
    fields.issuelinks = [...(fields.issuelinks ?? []), link];
    return;
  }

  throw new JiraReplayError(issueKey, "Link changelog item has neither from nor to");
}

/**
 * Reconstructs the issue as it stood at `cutoffIso`, or null when the issue
 * did not exist yet (created strictly after the cutoff).
 *
 * CUTOFF CONVENTION: a changelog history entry with `created` = T records a
 * transition that took effect AT T. "State as of cutoff C" therefore means:
 * every entry with created <= C has already been applied (including entries
 * exactly at C), and every entry with created > C must be undone. We walk
 * histories in reverse chronological order from the current field values,
 * inverting each post-cutoff item (new value -> old value). An issue with
 * created <= C exists at C; created > C returns null.
 *
 * Pure and total: never mutates its input, never performs I/O. Changelog
 * items that touch a mapped field but cannot be inverted (unparseable story
 * points, malformed link items, parent/epic changes) throw JiraReplayError
 * rather than silently producing a wrong history. Fields with no changelog
 * entries are, by construction, valid at every cutoff.
 *
 * The result is a plain JiraIssue (the exact shape mapJiraIssue consumes),
 * so reconstructed issues flow through the existing
 * mapJiraIssue -> WorkItemInput pipeline unchanged.
 */
export function reconstructIssueAsOf(issue: JiraChangelogIssue, cutoffIso: string): JiraIssue | null {
  const cutoffMs = parseIso(cutoffIso, issue.key, "cutoff");
  const createdMs = parseIso(issue.created, issue.key, "issue created");
  if (createdMs > cutoffMs) return null;

  const fields: JiraIssueFields = structuredClone(issue.fields ?? {});

  const histories = [...(issue.changelog?.histories ?? [])]
    .map((history) => ({
      atMs: parseIso(history.created, issue.key, "changelog history created"),
      items: history.items ?? [],
    }))
    .sort((a, b) => b.atMs - a.atMs);

  for (const history of histories) {
    if (history.atMs <= cutoffMs) break; // sorted newest-first; the rest are already in force
    // Items within one entry are simultaneous; undo them in reverse listed
    // order for determinism.
    for (let i = history.items.length - 1; i >= 0; i -= 1) {
      undoItem(fields, history.items[i], issue.key);
    }
  }

  return { id: issue.id, key: issue.key, fields };
}
