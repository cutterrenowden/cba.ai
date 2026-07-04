export type IntegrationProviderId =
  | "slack"
  | "hris"
  | "payroll"
  | "project_management"
  | "github_jira"
  | "time_tracking"
  | "finance"
  | "google_workspace"
  | "microsoft_365"
  | "ai_provider_pricing";

export interface IntegrationProviderMeta {
  id: IntegrationProviderId;
  name: string;
  description: string;
  defaultScopes: string[];
  dataCategories: string[];
  privacyWarning: string;
}

export interface ConnectInput {
  credentials?: Record<string, string>;
  scopes?: string[];
}

export interface ConnectResult {
  status: "connected" | "disconnected" | "error";
  message: string;
  credentialsStored: Record<string, string>;
}

export interface NotificationInput {
  eventType: string;
  title: string;
  summary: string;
  deepLink: string;
}

export interface NotificationResult {
  success: boolean;
  providerMessageId: string;
  payload: Record<string, unknown>;
}

export interface IntegrationProvider {
  meta: IntegrationProviderMeta;
  connect(input: ConnectInput): Promise<ConnectResult>;
  disconnect(): Promise<ConnectResult>;
  health(): Promise<{ ok: boolean; detail: string }>;
  notify?(input: NotificationInput): Promise<NotificationResult>;
}
