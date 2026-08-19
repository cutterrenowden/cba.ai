/**
 * DEMO-MODE JIRA BOUNDARY — explicit, env-gated, and narrow.
 *
 * When `DEMO_JIRA=1` and the connect form's base URL is the designated demo
 * host, the Jira HTTP transport is replaced with a fixture server that
 * answers the two endpoints the real client calls (`/rest/api/3/myself` and
 * `/rest/api/3/search/jql`) from the committed `meridian-backlog` fixture.
 * EVERYTHING else — credential encryption, connection rows, sync runs, issue
 * mapping, work-item upserts, analysis, planning — is the real production
 * pipeline. This file is the entire extent of the demo fixture; no result
 * number originates here.
 */
// Static import (not `loadFixture`): the fixture must be inlined into the
// server bundle - the production standalone image has no fixtures directory.
import meridianBacklogJson from "@cba/contracts/fixtures/meridian-backlog.json";

export const DEMO_JIRA_HOST = "https://meridian-demo.atlassian.net";

export function demoJiraEnabled(baseUrl?: string): boolean {
  if (process.env.DEMO_JIRA !== "1") return false;
  if (baseUrl === undefined) return true; // sync: connection row already holds the demo host
  return baseUrl.replace(/\/$/, "") === DEMO_JIRA_HOST;
}

type BacklogItem = {
  externalKey: string;
  title: string;
  description: string;
  labels: string[];
  dependencies: string[];
  securitySensitivity: string;
  estimatedHours: { optimistic: number; expected: number; pessimistic: number };
};

/** Plain text wrapped as a minimal ADF document (what Jira Cloud returns). */
function adf(text: string) {
  return {
    type: "doc",
    version: 1,
    content: text
      ? [{ type: "paragraph", content: [{ type: "text", text }] }]
      : [],
  };
}

function demoIssues() {
  const backlog = meridianBacklogJson as unknown as {
    data: { items: BacklogItem[] };
  };
  return backlog.data.items.map((item) => ({
    id: item.externalKey,
    key: item.externalKey,
    fields: {
      summary: item.title,
      description: adf(
        item.description ||
          (item.securitySensitivity === "high"
            ? "Security-sensitive: senior human review required."
            : ""),
      ),
      labels: item.labels,
      status: { name: "To Do" },
      issuetype: { name: "Task" },
      priority: { name: item.securitySensitivity === "high" ? "Highest" : "Medium" },
      // A fixed timestamp: the demo is deterministic by construction.
      updated: "2026-08-01T09:00:00.000+0000",
      // Story-points estimate field (the mapper's only estimate source for
      // Jira items). The product converts points x STORY_POINT_HOURS (6), so
      // the demo serves expected-hours / 6 and the REAL conversion lands on
      // the authored effort exactly.
      customfield_10016: item.estimatedHours.expected / 6,
      issuelinks: item.dependencies.map((dep) => ({
        type: { inward: "is blocked by", outward: "blocks" },
        inwardIssue: { key: dep },
      })),
    },
  }));
}

/**
 * A `fetch` that serves the demo Jira. Passed to the REAL `connectJira` /
 * `syncJira` as their injectable transport; the credentials the form submits
 * are validated, encrypted, and stored exactly as live ones would be.
 */
export function demoJiraFetch(): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/rest/api/3/myself")) {
      return Response.json({
        accountId: "demo-meridian-bot",
        displayName: "Meridian Planning Bot",
        emailAddress: "planning-bot@meridian.example",
      });
    }
    if (url.includes("/rest/api/3/search/jql")) {
      return Response.json({ issues: demoIssues(), isLast: true });
    }
    return new Response("demo Jira serves only myself and search", { status: 404 });
  }) as typeof fetch;
}
