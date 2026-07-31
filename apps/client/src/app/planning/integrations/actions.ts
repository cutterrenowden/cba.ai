"use server";

import { can } from "@cba/api";
import { JiraConnectRequestSchema, JiraSyncRequestSchema } from "@cba/contracts";
import type { IntegrationStatus, SyncRunResponse } from "@cba/contracts";

import { requireUser } from "@/lib/auth";
import { dataSource } from "@/lib/planning-data-source";
import type { PlanningApiError } from "@/components/planning/ui";

const FORBIDDEN_ERROR: PlanningApiError = {
  code: "FORBIDDEN",
  message: "Your role does not have permission to manage integrations.",
  retryable: false,
};

type FieldName = "baseUrl" | "email" | "apiToken";

export type ConnectJiraState =
  | { status: "idle" }
  | { status: "field_error"; fieldErrors: Partial<Record<FieldName, string>> }
  | { status: "error"; error: PlanningApiError }
  | { status: "success"; integrations: IntegrationStatus[] };

export async function connectJiraAction(
  _prevState: ConnectJiraState,
  formData: FormData,
): Promise<ConnectJiraState> {
  const user = await requireUser();
  if (!can(user, "manageIntegrations")) return { status: "error", error: FORBIDDEN_ERROR };

  const raw = {
    baseUrl: String(formData.get("baseUrl") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    apiToken: String(formData.get("apiToken") ?? ""),
  };

  const parsed = JiraConnectRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<FieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "baseUrl" || key === "email" || key === "apiToken") {
        fieldErrors[key] = issue.message;
      }
    }
    return { status: "field_error", fieldErrors };
  }

  const result = await dataSource.connectJira(parsed.data);
  if (!result.ok) return { status: "error", error: result.error };
  return { status: "success", integrations: result.data.integrations };
}

export type DisconnectJiraState =
  | { status: "idle" }
  | { status: "error"; error: PlanningApiError }
  | { status: "success"; integrations: IntegrationStatus[] };

export async function disconnectJiraAction(
  _prevState: DisconnectJiraState,
  _formData: FormData,
): Promise<DisconnectJiraState> {
  const user = await requireUser();
  if (!can(user, "manageIntegrations")) return { status: "error", error: FORBIDDEN_ERROR };

  const result = await dataSource.disconnectJira();
  if (!result.ok) return { status: "error", error: result.error };
  return { status: "success", integrations: result.data.integrations };
}

export type DeleteJiraDataState =
  | { status: "idle" }
  | { status: "error"; error: PlanningApiError }
  | { status: "success"; workItemsDeleted: number; syncRunsDeleted: number };

export async function deleteJiraDataAction(
  _prevState: DeleteJiraDataState,
  _formData: FormData,
): Promise<DeleteJiraDataState> {
  const user = await requireUser();
  if (!can(user, "manageIntegrations")) return { status: "error", error: FORBIDDEN_ERROR };

  const result = await dataSource.deleteJiraData();
  if (!result.ok) return { status: "error", error: result.error };
  return {
    status: "success",
    workItemsDeleted: result.data.workItemsDeleted,
    syncRunsDeleted: result.data.syncRunsDeleted,
  };
}

export type SyncJiraState =
  | { status: "idle" }
  | { status: "error"; error: PlanningApiError }
  | { status: "success"; result: SyncRunResponse };

export async function syncJiraAction(
  _prevState: SyncJiraState,
  formData: FormData,
): Promise<SyncJiraState> {
  const user = await requireUser();
  if (!can(user, "manageIntegrations")) return { status: "error", error: FORBIDDEN_ERROR };

  const projectKeyRaw = String(formData.get("projectKey") ?? "").trim();
  const parsed = JiraSyncRequestSchema.safeParse(projectKeyRaw ? { projectKey: projectKeyRaw } : {});
  if (!parsed.success) {
    return {
      status: "error",
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid sync request.",
        retryable: false,
      },
    };
  }

  const result = await dataSource.syncJira(parsed.data);
  if (!result.ok) return { status: "error", error: result.error };
  return { status: "success", result: result.data };
}
