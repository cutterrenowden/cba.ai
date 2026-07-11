import { describe, expect, it } from "vitest";
import { WorkItemInputSchema } from "@cba/contracts";

import { flattenAdf, mapJiraIssue, trimJiraIssue } from "./map";
import type { JiraIssue } from "./types";

/** Synthetic Jira Cloud issue covering every mapped field. No real data. */
const syntheticIssue: JiraIssue = {
  id: "10042",
  key: "CBA-7",
  fields: {
    summary: "  Implement capacity CSV export  ",
    description: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Export utilization rows " }, { type: "text", text: "as CSV." }],
        },
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Include role level" }] }] },
          ],
        },
      ],
    },
    labels: ["reporting", "Security-review"],
    status: { name: "In Progress" },
    issuetype: { name: "Story" },
    priority: { name: "Highest" },
    updated: "2026-07-10T09:12:00.000+0000",
    issuelinks: [
      {
        type: { name: "Blocks", inward: "is blocked by", outward: "blocks" },
        inwardIssue: { key: "CBA-3" },
      },
      {
        type: { name: "Blocks", inward: "is blocked by", outward: "blocks" },
        outwardIssue: { key: "CBA-9" }, // this issue blocks CBA-9; not a dependency
      },
      {
        type: { name: "Relates", inward: "relates to", outward: "relates to" },
        inwardIssue: { key: "CBA-4" }, // unrelated link type; ignored
      },
    ],
    parent: { key: "CBA-1", fields: { summary: "Reporting epic" } },
    customfield_10016: 5,
  },
};

describe("mapJiraIssue", () => {
  it("maps a full issue to a schema-valid WorkItemInput", () => {
    const mapped = mapJiraIssue(syntheticIssue);
    const parsed = WorkItemInputSchema.parse(mapped);

    expect(parsed.externalKey).toBe("CBA-7");
    expect(parsed.title).toBe("Implement capacity CSV export");
    expect(parsed.description).toBe("Export utilization rows as CSV.\nInclude role level");
    expect(parsed.labels).toEqual(["reporting", "Security-review"]);
    expect(parsed.dependencies).toEqual(["CBA-3"]);
    expect(parsed.storyPoints).toBe(5);
    expect(parsed.status).toBe("In Progress");
    expect(parsed.priority).toBe("critical");
    expect(parsed.securitySensitivity).toBe("high");
    expect(parsed.epic).toBe("Reporting epic");
    expect(parsed.source).toBe("github_jira");
  });

  it("handles a minimal issue without optional fields", () => {
    const mapped = mapJiraIssue({ id: "1", key: "CBA-8", fields: {} });
    const parsed = WorkItemInputSchema.parse(mapped);

    expect(parsed.title).toBe("CBA-8"); // falls back to the key
    expect(parsed.description).toBe("");
    expect(parsed.dependencies).toEqual([]);
    expect(parsed.securitySensitivity).toBe("none");
    expect(parsed.storyPoints).toBeUndefined();
  });
});

describe("flattenAdf", () => {
  it("returns empty string for null", () => {
    expect(flattenAdf(null)).toBe("");
  });

  it("collapses repeated newlines", () => {
    const text = flattenAdf({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a" }] },
        { type: "paragraph", content: [] },
        { type: "paragraph", content: [{ type: "text", text: "b" }] },
      ],
    });
    expect(text).toBe("a\nb");
  });
});

describe("trimJiraIssue", () => {
  it("keeps only the mapped surface (no assignee/reporter/comments)", () => {
    const trimmed = trimJiraIssue(syntheticIssue);
    expect(Object.keys(trimmed).sort()).toEqual([
      "dependencies",
      "id",
      "key",
      "labels",
      "parentKey",
      "priority",
      "status",
      "storyPoints",
      "summary",
      "updated",
      "issueType",
    ].sort());
    expect(trimmed.key).toBe("CBA-7");
    expect(JSON.stringify(trimmed)).not.toContain("emailAddress");
  });
});
