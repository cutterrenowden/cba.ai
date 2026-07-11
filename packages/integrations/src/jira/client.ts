/**
 * Minimal Jira Cloud REST v3 client (API token + Basic auth - pilot posture;
 * OAuth 2.0 3LO is the planned production upgrade).
 *
 * DB-free and fetch-injected for tests. The API token is used only to build
 * the Authorization header and never appears in errors or logs.
 */
import {
  JiraAuthError,
  JiraRequestError,
  JiraUnavailableError,
  type JiraCredentials,
  type JiraIssue,
  type JiraMyself,
  type JiraSearchPage,
} from "./types";

const REQUEST_TIMEOUT_MS = 30_000;
const PAGE_SIZE = 100;

/** Fields requested from Jira - the full read surface of this integration. */
export const JIRA_ISSUE_FIELDS = [
  "summary",
  "description",
  "labels",
  "status",
  "issuetype",
  "priority",
  "updated",
  "issuelinks",
  "parent",
  // Common story-points custom fields across Jira Cloud site templates.
  "customfield_10016",
  "customfield_10026",
  "customfield_10028",
  "customfield_10004",
];

export interface JiraClientOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface JiraSearchOptions {
  jql: string;
  maxItems: number;
}

export class JiraClient {
  private readonly credentials: JiraCredentials;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(credentials: JiraCredentials, options: JiraClientOptions = {}) {
    this.credentials = credentials;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  }

  /** Validates the credentials; used by the connect flow. */
  async getMyself(): Promise<JiraMyself> {
    return (await this.request("/rest/api/3/myself")) as JiraMyself;
  }

  /** Paginated JQL search, capped at maxItems. */
  async searchIssues({ jql, maxItems }: JiraSearchOptions): Promise<JiraIssue[]> {
    const issues: JiraIssue[] = [];
    let nextPageToken: string | undefined;

    while (issues.length < maxItems) {
      const params = new URLSearchParams({
        jql,
        maxResults: String(Math.min(PAGE_SIZE, maxItems - issues.length)),
        fields: JIRA_ISSUE_FIELDS.join(","),
      });
      if (nextPageToken) params.set("nextPageToken", nextPageToken);

      const page = (await this.request(`/rest/api/3/search/jql?${params}`)) as JiraSearchPage;
      issues.push(...(page.issues ?? []));

      if (!page.nextPageToken || page.isLast || (page.issues ?? []).length === 0) break;
      nextPageToken = page.nextPageToken;
    }

    return issues.slice(0, maxItems);
  }

  private async request(path: string): Promise<unknown> {
    const url = new URL(path, this.credentials.baseUrl).toString();
    const auth = Buffer.from(`${this.credentials.email}:${this.credentials.apiToken}`).toString("base64");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        headers: {
          authorization: `Basic ${auth}`,
          accept: "application/json",
        },
        signal: controller.signal,
      });
    } catch (err) {
      throw new JiraUnavailableError(
        err instanceof Error && err.name === "AbortError" ? "request timed out" : "network error",
      );
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 401 || response.status === 403) {
      throw new JiraAuthError(response.status);
    }
    if (response.status >= 500) {
      throw new JiraUnavailableError(`status ${response.status}`);
    }
    if (!response.ok) {
      // Body may contain JQL error messages; never the credentials.
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      throw new JiraRequestError(response.status, detail);
    }

    return response.json();
  }
}
