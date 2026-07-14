/**
 * Jira Cloud REST v3 types - only the fields this integration reads.
 * Raw payloads are trimmed to this surface before storage (data minimization:
 * no comments, avatars, reporter/assignee emails, or watcher lists).
 */

export interface JiraCredentials {
  /** https://<site>.atlassian.net */
  baseUrl: string;
  /** Login email of the (preferably dedicated service) account. */
  email: string;
  /** Jira Cloud API token. Never logged or echoed in errors. */
  apiToken: string;
}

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
  /** Story points live in site-specific custom fields; see map.ts. */
  [customField: string]: unknown;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: JiraIssueFields;
}

export interface JiraMyself {
  accountId: string;
  displayName?: string;
  emailAddress?: string;
}

export interface JiraSearchPage {
  issues: JiraIssue[];
  nextPageToken?: string;
  isLast?: boolean;
}

/** Credentials rejected by Jira (401/403). Not retryable. */
export class JiraAuthError extends Error {
  readonly remoteStatus: number;
  constructor(status: number) {
    super(`Jira rejected the request with status ${status}`);
    this.name = "JiraAuthError";
    this.remoteStatus = status;
  }
}

/** Jira unreachable or 5xx. Retryable. */
export class JiraUnavailableError extends Error {
  constructor(detail: string) {
    super(`Jira is unavailable: ${detail}`);
    this.name = "JiraUnavailableError";
  }
}

/** Any other non-2xx (bad JQL, unknown project, ...). Not retryable. */
export class JiraRequestError extends Error {
  readonly remoteStatus: number;
  constructor(status: number, detail: string) {
    super(`Jira request failed (${status}): ${detail}`);
    this.name = "JiraRequestError";
    this.remoteStatus = status;
  }
}
