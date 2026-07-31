/**
 * Synthetic changelog-shaped fixtures for historical replay. No real data.
 *
 * Shape mirrors Jira search with `expand=changelog`:
 * { issues: [{ key, created, fields (CURRENT state), changelog: { histories:
 *   [{ created, items: [{ field, fieldId?, from?, fromString?, to?, toString? }] }] } }] }
 *
 * The expected as-of-cutoff states are encoded here EXPLICITLY (as the
 * normalized WorkItemInput each issue maps to at REPLAY_CUTOFF), so tests
 * compare against hand-written truth instead of re-deriving it.
 */
import type { WorkItemInput } from "@cba/contracts";

import type { JiraAdfNode } from "./types";
import type { JiraChangelogIssue } from "./replay";

/** The planning cutoff all expected states below are frozen at. */
export const REPLAY_CUTOFF = "2026-06-15T00:00:00.000Z";

/** "Now" for identity tests: later than every changelog entry in the fixture. */
export const REPLAY_NOW = "2026-07-30T00:00:00.000Z";

function paragraph(text: string): JiraAdfNode {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

export interface JiraReplayFixture {
  /** Search-with-changelog payload: current state + full mutation history. */
  search: { issues: JiraChangelogIssue[] };
  /** key -> normalized state at REPLAY_CUTOFF (null = created after cutoff). */
  expectedAtCutoff: Record<string, WorkItemInput | null>;
}

export const replayFixture: JiraReplayFixture = {
  search: {
    issues: [
      // REPLAY-1: created well before the cutoff, then mutated repeatedly
      // after it (summary twice, points, status, description, labels, and a
      // dependency link added). Also carries one entry EXACTLY at the cutoff
      // (the summary -> "...v1" rename), which by convention is already in
      // force at the cutoff.
      {
        id: "20001",
        key: "REPLAY-1",
        created: "2026-05-01T10:00:00.000Z",
        fields: {
          summary: "Export capacity report v2",
          description: paragraph("New CSV exporter with role columns."),
          labels: ["reporting", "urgent"],
          status: { name: "Done" },
          issuetype: { name: "Story" },
          priority: { name: "High" }, // never changed: valid at every cutoff
          updated: "2026-07-01T09:00:00.000Z",
          issuelinks: [
            {
              type: { name: "Blocks", inward: "is blocked by", outward: "blocks" },
              inwardIssue: { key: "REPLAY-3" },
            },
          ],
          customfield_10016: 8,
        },
        changelog: {
          histories: [
            {
              created: "2026-05-20T09:00:00.000Z", // before cutoff: stays applied
              items: [
                { field: "status", fieldId: "status", from: "1", fromString: "To Do", to: "3", toString: "In Progress" },
                { field: "Story Points", fieldId: "customfield_10016", from: null, fromString: null, to: null, toString: "5" },
              ],
            },
            {
              created: "2026-06-14T23:59:59.000Z", // just before cutoff: stays applied
              items: [
                { field: "labels", fieldId: "labels", from: null, fromString: "", to: null, toString: "reporting" },
              ],
            },
            {
              created: "2026-06-15T00:00:00.000Z", // EXACTLY at cutoff: in force at cutoff
              items: [
                { field: "summary", fieldId: "summary", from: null, fromString: "Export capacity report", to: null, toString: "Export capacity report v1" },
              ],
            },
            {
              created: "2026-06-20T10:00:00.000Z", // after cutoff: undone
              items: [
                { field: "summary", fieldId: "summary", from: null, fromString: "Export capacity report v1", to: null, toString: "Export capacity CSV" },
                { field: "description", fieldId: "description", from: null, fromString: "Old exporter description.", to: null, toString: "Interim description." },
                { field: "Link", from: null, fromString: null, to: "REPLAY-3", toString: "This issue is blocked by REPLAY-3" },
              ],
            },
            {
              created: "2026-07-01T09:00:00.000Z", // after cutoff: undone
              items: [
                { field: "summary", fieldId: "summary", from: null, fromString: "Export capacity CSV", to: null, toString: "Export capacity report v2" },
                { field: "Story Points", fieldId: "customfield_10016", from: null, fromString: "5", to: null, toString: "8" },
                { field: "status", fieldId: "status", from: "3", fromString: "In Progress", to: "5", toString: "Done" },
                { field: "description", fieldId: "description", from: null, fromString: "Interim description.", to: null, toString: "New CSV exporter with role columns." },
                { field: "labels", fieldId: "labels", from: null, fromString: "reporting", to: null, toString: "reporting urgent" },
              ],
            },
          ],
        },
      },

      // REPLAY-2: created AFTER the cutoff. Must be excluded (null) from
      // as-of reconstruction at REPLAY_CUTOFF.
      {
        id: "20002",
        key: "REPLAY-2",
        created: "2026-07-02T08:00:00.000Z",
        fields: {
          summary: "Add SSO audit log",
          description: paragraph("Log admin SSO events."),
          labels: ["security"],
          status: { name: "In Progress" },
          issuetype: { name: "Story" },
          priority: { name: "Medium" },
          updated: "2026-07-10T11:00:00.000Z",
          issuelinks: [],
          customfield_10016: 3,
        },
        changelog: {
          histories: [
            {
              created: "2026-07-10T11:00:00.000Z",
              items: [
                { field: "status", fieldId: "status", from: "1", fromString: "To Do", to: "3", toString: "In Progress" },
              ],
            },
          ],
        },
      },

      // REPLAY-3: most fields never changed (current values valid at every
      // cutoff); one status mutation after the cutoff, and a dependency link
      // to REPLAY-4 that was REMOVED after the cutoff (so it must reappear
      // in the as-of state).
      {
        id: "20003",
        key: "REPLAY-3",
        created: "2026-04-10T12:00:00.000Z",
        fields: {
          summary: "Rotate service credentials",
          description: paragraph("Rotate all service account tokens."),
          labels: ["security-audit"],
          status: { name: "Done" },
          issuetype: { name: "Task" },
          priority: { name: "Highest" },
          updated: "2026-07-08T09:00:00.000Z",
          issuelinks: [
            {
              type: { name: "Blocks", inward: "is blocked by", outward: "blocks" },
              inwardIssue: { key: "REPLAY-1" },
            },
          ],
          customfield_10016: 2,
        },
        changelog: {
          histories: [
            {
              created: "2026-07-05T14:00:00.000Z", // after cutoff: undone
              items: [
                { field: "status", fieldId: "status", from: "3", fromString: "In Progress", to: "5", toString: "Done" },
              ],
            },
            {
              created: "2026-07-08T09:00:00.000Z", // after cutoff: link removal, undone
              items: [
                { field: "Link", from: "REPLAY-4", fromString: "This issue is blocked by REPLAY-4", to: null, toString: null },
              ],
            },
          ],
        },
      },
    ],
  },

  // Hand-written truth: the normalized WorkItemInput each issue maps to as of
  // REPLAY_CUTOFF (after mapJiraIssue).
  expectedAtCutoff: {
    "REPLAY-1": {
      externalKey: "REPLAY-1",
      title: "Export capacity report v1", // rename exactly at cutoff is in force
      description: "Old exporter description.",
      acceptanceCriteria: [],
      labels: ["reporting"],
      dependencies: [], // blocked-by link only added 2026-06-20
      blockers: [],
      storyPoints: 5,
      status: "In Progress",
      priority: "high",
      securitySensitivity: "none",
      source: "jira",
    },
    "REPLAY-2": null, // created after the cutoff
    "REPLAY-3": {
      externalKey: "REPLAY-3",
      title: "Rotate service credentials",
      description: "Rotate all service account tokens.",
      acceptanceCriteria: [],
      labels: ["security-audit"],
      dependencies: ["REPLAY-1", "REPLAY-4"], // REPLAY-4 removed only after cutoff
      blockers: [],
      storyPoints: 2,
      status: "In Progress",
      priority: "critical",
      securitySensitivity: "high",
      source: "jira",
    },
  },
};

/**
 * A tracked field (story points) with an unparseable changelog value.
 * Reconstruction across the bad entry must throw, never silently skip.
 */
export const malformedStoryPointsIssue: JiraChangelogIssue = {
  id: "20009",
  key: "REPLAY-9",
  created: "2026-05-01T10:00:00.000Z",
  fields: {
    summary: "Broken changelog specimen",
    labels: [],
    status: { name: "To Do" },
    customfield_10016: 8,
  },
  changelog: {
    histories: [
      {
        created: "2026-07-01T09:00:00.000Z", // after cutoff, so it must be undone
        items: [
          { field: "Story Points", fieldId: "customfield_10016", from: null, fromString: "five", to: null, toString: "8" },
        ],
      },
    ],
  },
};
