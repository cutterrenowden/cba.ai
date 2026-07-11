import { describe, expect, it, vi } from "vitest";

import { JiraClient } from "./client";
import { JiraAuthError, JiraRequestError, JiraUnavailableError } from "./types";

const credentials = {
  baseUrl: "https://acme-pilot.atlassian.net",
  email: "svc@acme.test",
  apiToken: "not-a-real-token",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("JiraClient (injected fetch, no network)", () => {
  it("sends Basic auth built from email:token and hits /myself", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toBe("https://acme-pilot.atlassian.net/rest/api/3/myself");
      const headers = init?.headers as Record<string, string>;
      const expected = Buffer.from("svc@acme.test:not-a-real-token").toString("base64");
      expect(headers.authorization).toBe(`Basic ${expected}`);
      return jsonResponse({ accountId: "abc123", displayName: "CBA Service" });
    });

    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    const myself = await client.getMyself();
    expect(myself.accountId).toBe("abc123");
  });

  it("paginates search with nextPageToken and respects maxItems", async () => {
    const pages = [
      { issues: [{ id: "1", key: "CBA-1", fields: {} }, { id: "2", key: "CBA-2", fields: {} }], nextPageToken: "t2" },
      { issues: [{ id: "3", key: "CBA-3", fields: {} }], isLast: true },
    ];
    let call = 0;
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const parsed = new URL(String(url));
      expect(parsed.pathname).toBe("/rest/api/3/search/jql");
      expect(parsed.searchParams.get("jql")).toBe("project = CBA");
      if (call === 1) expect(parsed.searchParams.get("nextPageToken")).toBe("t2");
      return jsonResponse(pages[call++]);
    });

    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    const issues = await client.searchIssues({ jql: "project = CBA", maxItems: 10 });
    expect(issues.map((issue) => issue.key)).toEqual(["CBA-1", "CBA-2", "CBA-3"]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("stops pulling once maxItems is reached", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ issues: [{ id: "1", key: "CBA-1", fields: {} }, { id: "2", key: "CBA-2", fields: {} }], nextPageToken: "more" }),
    );
    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    const issues = await client.searchIssues({ jql: "project = CBA", maxItems: 2 });
    expect(issues).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("maps 401 to JiraAuthError without echoing the token", async () => {
    const fetchImpl = vi.fn(async () => new Response("unauthorized", { status: 401 }));
    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    const error = await client.getMyself().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(JiraAuthError);
    expect((error as Error).message).not.toContain("not-a-real-token");
  });

  it("maps 5xx to retryable JiraUnavailableError", async () => {
    const fetchImpl = vi.fn(async () => new Response("boom", { status: 503 }));
    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    await expect(client.getMyself()).rejects.toBeInstanceOf(JiraUnavailableError);
  });

  it("maps 400 (bad JQL) to JiraRequestError with detail", async () => {
    const fetchImpl = vi.fn(async () => new Response("Field 'proj' does not exist", { status: 400 }));
    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    const error = await client.searchIssues({ jql: "proj = X", maxItems: 10 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(JiraRequestError);
    expect((error as Error).message).toContain("does not exist");
  });

  it("maps network failure to JiraUnavailableError", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const client = new JiraClient(credentials, { fetchImpl: fetchImpl as typeof fetch });
    await expect(client.getMyself()).rejects.toBeInstanceOf(JiraUnavailableError);
  });
});
