import type {
  ConnectInput,
  ConnectResult,
  IntegrationProvider,
  IntegrationProviderId,
  IntegrationProviderMeta,
  NotificationInput,
  NotificationResult,
} from "./types";

const PRIVACY =
  "Integrations are optional, permissioned, logged, and revocable. Only grant least-privilege scopes. Do not sync protected characteristics.";

function meta(
  id: IntegrationProviderId,
  name: string,
  description: string,
  defaultScopes: string[],
  dataCategories: string[],
): IntegrationProviderMeta {
  return {
    id,
    name,
    description,
    defaultScopes,
    dataCategories,
    privacyWarning: PRIVACY,
  };
}

function mockProvider(
  providerMeta: IntegrationProviderMeta,
  withNotify = false,
): IntegrationProvider {
  let connected = false;
  let credentials: Record<string, string> = {};

  const base: IntegrationProvider = {
    meta: providerMeta,
    async connect(input: ConnectInput): Promise<ConnectResult> {
      // TODO: replace with real OAuth / API credentials when available
      connected = true;
      credentials = {
        ...input.credentials,
        mock: "true",
        connectedAt: new Date().toISOString(),
      };
      return {
        status: "connected",
        message: `${providerMeta.name} connected (mock).`,
        credentialsStored: credentials,
      };
    },
    async disconnect(): Promise<ConnectResult> {
      connected = false;
      credentials = {};
      return {
        status: "disconnected",
        message: `${providerMeta.name} disconnected.`,
        credentialsStored: {},
      };
    },
    async health() {
      return {
        ok: connected,
        detail: connected ? "mock-connected" : "disconnected",
      };
    },
  };

  if (withNotify) {
    base.notify = async (
      input: NotificationInput,
    ): Promise<NotificationResult> => {
      // Connection gating is enforced by the API using DB status.
      const providerMessageId = `mock-slack-${Date.now()}`;
      return {
        success: true,
        providerMessageId,
        payload: {
          channel: credentials.channel ?? "#cba-alerts",
          text: `${input.title}: ${input.summary} ${input.deepLink}`,
          eventType: input.eventType,
          // Avoid sensitive details by default
          redacted: true,
        },
      };
    };
  }

  return base;
}

export const PROVIDERS: Record<IntegrationProviderId, IntegrationProvider> = {
  slack: mockProvider(
    meta(
      "slack",
      "Slack",
      "Notifications for analysis status, review requests, and report summaries.",
      ["chat:write", "channels:read"],
      ["notification metadata", "deep links"],
    ),
    true,
  ),
  hris: mockProvider(
    meta(
      "hris",
      "HRIS",
      "Department and role cost context (no candidate ranking).",
      ["employees:read"],
      ["department", "role cost bands"],
    ),
  ),
  payroll: mockProvider(
    meta(
      "payroll",
      "Payroll",
      "Wage and burden assumptions.",
      ["rates:read"],
      ["fully loaded rates"],
    ),
  ),
  project_management: mockProvider(
    meta(
      "project_management",
      "Project management",
      "Task history and deadlines.",
      ["projects:read"],
      ["task metadata", "deadlines"],
    ),
  ),
  github_jira: mockProvider(
    meta(
      "github_jira",
      "GitHub / Jira",
      "Engineering effort history.",
      ["issues:read", "repos:read"],
      ["issue metadata", "cycle time"],
    ),
  ),
  time_tracking: mockProvider(
    meta(
      "time_tracking",
      "Time tracking",
      "Outcome calibration inputs.",
      ["entries:read"],
      ["hours by task type"],
    ),
  ),
  finance: mockProvider(
    meta(
      "finance",
      "Finance system",
      "Budget and cost-center data.",
      ["budgets:read"],
      ["cost centers", "budget codes"],
    ),
  ),
  google_workspace: mockProvider(
    meta(
      "google_workspace",
      "Google Workspace",
      "Optional document retrieval and notifications.",
      ["drive.readonly"],
      ["approved policy docs"],
    ),
  ),
  microsoft_365: mockProvider(
    meta(
      "microsoft_365",
      "Microsoft 365",
      "Optional document retrieval and notifications.",
      ["Files.Read.All"],
      ["approved policy docs"],
    ),
  ),
  ai_provider_pricing: mockProvider(
    meta(
      "ai_provider_pricing",
      "AI provider pricing",
      "Model pricing and usage snapshots.",
      ["pricing:read"],
      ["token prices", "usage totals"],
    ),
  ),
};

export function getProvider(id: IntegrationProviderId): IntegrationProvider {
  return PROVIDERS[id];
}
