/**
 * Structural checks over the synthetic Jira workspaces — DB-free, LLM-free.
 * These prove the fixtures are well-formed and honestly labeled, not that
 * the pipeline behaves well on them.
 */
import { describe, expect, it } from "vitest";
import { ContextImportSchema } from "@cba/contracts";

import {
  AUTHORED_WORKSPACES,
  SYNTHETIC_LABEL,
  allWorkspaces,
  toBacklogText,
  workspacesForSet,
} from "./index";
import { WORKSPACE_EXPECTATIONS } from "./expectations";

describe("synthetic workspace registry", () => {
  it("keeps dev/regression/holdout sets disjoint and non-empty", () => {
    const dev = workspacesForSet("dev");
    const regression = workspacesForSet("regression");
    const holdout = workspacesForSet("holdout");
    expect(dev.length).toBeGreaterThanOrEqual(3);
    expect(regression.length).toBeGreaterThanOrEqual(2);
    expect(holdout.length).toBeGreaterThanOrEqual(2);
    const ids = allWorkspaces().map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("labels every workspace and every issue as synthetic", () => {
    for (const workspace of allWorkspaces()) {
      expect(workspace.displayName.startsWith("SYNTHETIC — ")).toBe(true);
      for (const issue of workspace.jiraIssues) {
        expect(issue.fields.labels, issue.key).toContain(SYNTHETIC_LABEL);
      }
    }
  });

  it("has an expectations entry for every workspace and no orphans", () => {
    const workspaceIds = new Set(AUTHORED_WORKSPACES.map((w) => w.id));
    const expectationIds = WORKSPACE_EXPECTATIONS.map((e) => e.workspaceId);
    expect(new Set(expectationIds).size).toBe(expectationIds.length);
    for (const id of expectationIds) expect(workspaceIds.has(id), id).toBe(true);
    for (const id of workspaceIds) {
      expect(expectationIds.includes(id), `missing expectations for ${id}`).toBe(true);
    }
  });
});

describe("issue structure", () => {
  it("has unique keys and resolvable blocked-by links per workspace", () => {
    for (const workspace of allWorkspaces()) {
      const keys = new Set(workspace.jiraIssues.map((issue) => issue.key));
      expect(keys.size, workspace.id).toBe(workspace.jiraIssues.length);
      for (const authored of workspace.issues) {
        for (const dep of authored.blockedBy ?? []) {
          expect(
            workspace.issues.some((other) => other.key === dep),
            `${workspace.projectKey}-${authored.key} depends on missing ${workspace.projectKey}-${dep}`,
          ).toBe(true);
        }
      }
    }
  });

  it("produces Jira REST v3 shapes the production mapper reads", () => {
    for (const workspace of allWorkspaces()) {
      for (const issue of workspace.jiraIssues) {
        expect(issue.id).toBeTruthy();
        expect(issue.key.startsWith(`${workspace.projectKey}-`)).toBe(true);
        expect(issue.fields.summary?.length ?? 0).toBeGreaterThan(0);
        const description = issue.fields.description;
        if (description) {
          expect(description.type).toBe("doc");
          expect((description.content ?? []).length).toBeGreaterThan(0);
        }
        for (const link of issue.fields.issuelinks ?? []) {
          expect(link.type?.inward).toBe("is blocked by");
          expect(link.inwardIssue?.key).toBeTruthy();
        }
      }
    }
  });

  it("keeps deliberate messiness where the fixture intends it", () => {
    const mobile = allWorkspaces().find((w) => w.id === "mobile-release")!;
    // The intended dependency cycle survives authoring.
    const i311 = mobile.issues.find((i) => i.key === 311)!;
    const i312 = mobile.issues.find((i) => i.key === 312)!;
    expect(i311.blockedBy).toContain(312);
    expect(i312.blockedBy).toContain(311);
    // The stale Done item survives.
    expect(mobile.issues.some((i) => i.status === "Done")).toBe(true);
    // A meaningful share of issues is unestimated across the corpus.
    const all = allWorkspaces().flatMap((w) => w.issues);
    const unestimated = all.filter((i) => i.points === undefined);
    expect(unestimated.length / all.length).toBeGreaterThan(0.15);
  });
});

describe("contexts and derived text", () => {
  it("parses every workspace context against the contracts schema", () => {
    for (const workspace of AUTHORED_WORKSPACES) {
      const parsed = ContextImportSchema.safeParse(workspace.context);
      expect(parsed.success, `${workspace.id}: ${JSON.stringify(parsed.success ? "" : parsed.error.issues)}`).toBe(true);
    }
  });

  it("declares an ai_agent profile wherever the challenge involves agents", () => {
    for (const workspace of AUTHORED_WORKSPACES) {
      const hasAgents = workspace.context.team.resourceProfiles?.some((p) => p.type === "ai_agent");
      expect(hasAgents, workspace.id).toBe(true);
    }
  });

  it("renders deterministic backlog text with every issue present", () => {
    for (const workspace of allWorkspaces()) {
      const text = toBacklogText(workspace);
      expect(text).toContain("synthetic");
      for (const issue of workspace.issues) {
        expect(text).toContain(`${workspace.projectKey}-${issue.key}: `);
      }
      expect(toBacklogText(workspace)).toBe(text);
    }
  });
});
