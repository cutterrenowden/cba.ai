"use client";

import { useActionState, useEffect, useState } from "react";
import type { IntegrationStatus } from "@cba/contracts";

import {
  Banner,
  Button,
  ErrorBanner,
  FormField,
  Input,
  Panel,
  StatCard,
} from "@/components/planning/ui";
import { DELETION_COPY } from "@/lib/deletion-copy";

import {
  connectJiraAction,
  deleteJiraDataAction,
  disconnectJiraAction,
  syncJiraAction,
  type ConnectJiraState,
  type DeleteJiraDataState,
  type DisconnectJiraState,
  type SyncJiraState,
} from "./actions";

const IDLE_CONNECT: ConnectJiraState = { status: "idle" };
const IDLE_DISCONNECT: DisconnectJiraState = { status: "idle" };
const IDLE_SYNC: SyncJiraState = { status: "idle" };
const IDLE_DELETE_DATA: DeleteJiraDataState = { status: "idle" };

function findJira(integrations: IntegrationStatus[]): IntegrationStatus | undefined {
  return integrations.find((integration) => integration.provider === "jira");
}

function formatTimestamp(value: string | null): string {
  if (!value) return "Never";
  return new Date(value).toLocaleString();
}

export function IntegrationsJiraCard({
  initialStatus,
  demoPrefill,
}: {
  initialStatus: IntegrationStatus | undefined;
  /** Demo-mode connect prefill (see lib/jira-demo.ts); absent in production. */
  demoPrefill?: { baseUrl: string; email: string; apiToken: string };
}) {
  const [status, setStatus] = useState<IntegrationStatus | undefined>(initialStatus);

  const [connectState, connectAction, connectPending] = useActionState(
    connectJiraAction,
    IDLE_CONNECT,
  );
  const [disconnectState, disconnectAction, disconnectPending] = useActionState(
    disconnectJiraAction,
    IDLE_DISCONNECT,
  );
  const [syncState, syncAction, syncPending] = useActionState(syncJiraAction, IDLE_SYNC);
  const [deleteDataState, deleteDataAction, deleteDataPending] = useActionState(
    deleteJiraDataAction,
    IDLE_DELETE_DATA,
  );
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const [confirmingDeleteData, setConfirmingDeleteData] = useState(false);

  useEffect(() => {
    if (connectState.status === "success") setStatus(findJira(connectState.integrations));
  }, [connectState]);

  useEffect(() => {
    if (disconnectState.status === "success") {
      setStatus(findJira(disconnectState.integrations));
      setConfirmingDisconnect(false);
    }
  }, [disconnectState]);

  useEffect(() => {
    if (deleteDataState.status === "success") setConfirmingDeleteData(false);
  }, [deleteDataState]);

  const connected = status?.status === "connected";
  // Imported data can persist after disconnect, so the delete-data control is
  // available whenever a connection row exists (any known status).
  const hasConnectionRow = status !== undefined;

  return (
    <Panel title="Jira">
      <p className="mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Pulls backlog issues into the planning engine as normalized work items.
        Credentials are validated against Jira, encrypted at rest, and never
        redisplayed. Access is read-only — ARCHITECT never writes to your Jira.
      </p>
      <details className="mb-stack-md rounded-plan-lg border border-outline-variant bg-surface-container-low p-stack-sm">
        <summary className="cursor-pointer font-plan-sans text-body-sm text-on-surface">
          What gets imported, and what is sent to AI
        </summary>
        <div className="mt-stack-sm space-y-2 font-plan-sans text-body-sm text-on-surface-variant">
          <p>
            <strong className="text-on-surface">Imported from Jira:</strong>{" "}
            issue summary, description, labels, status, type, priority, updated
            date, links, parent, and story points. We do <em>not</em> import
            assignees, reporters, comments, attachments, or worklogs.
          </p>
          <p>
            <strong className="text-on-surface">Sent to the AI provider
            (Anthropic):</strong>{" "}
            only work-item titles and descriptions, to structure and profile the
            work. Your rates, budgets, staffing costs, and company context are
            never sent — they are priced deterministically in the engine.
          </p>
          <p>
            <strong className="text-on-surface">Choosing what feeds an
            analysis:</strong>{" "}
            when you create an analysis you pick which synced items to include.
            You can delete all imported Jira data below at any time.
          </p>
        </div>
      </details>

      <div className="mb-stack-md flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-plan-xl border px-2.5 py-1 font-plan-sans text-body-sm ${
            connected
              ? "border-outline-variant text-on-surface"
              : status?.status === "error"
                ? "border-rose/60 text-rose"
                : "border-outline-variant text-on-surface-variant"
          }`}
        >
          {connected ? "Connected" : status?.status === "error" ? "Connection error" : "Not connected"}
        </span>
        {status?.connectedTo ? (
          <span className="font-plan-sans text-body-sm text-on-surface-variant">
            {status.connectedTo}
          </span>
        ) : null}
      </div>

      {!connected ? (
        <form action={connectAction} className="max-w-md">
          <FormField
            label="Jira site base URL"
            htmlFor="baseUrl"
            hint="https://<site>.atlassian.net"
            error={connectState.status === "field_error" ? connectState.fieldErrors.baseUrl : undefined}
          >
            <Input
              id="baseUrl"
              name="baseUrl"
              type="url"
              defaultValue={demoPrefill?.baseUrl}
              placeholder="https://acme-pilot.atlassian.net"
              disabled={connectPending}
              required
            />
          </FormField>
          <FormField
            label="Account email"
            htmlFor="email"
            hint="Prefer a dedicated Jira service account with a scoped, expiring token."
            error={connectState.status === "field_error" ? connectState.fieldErrors.email : undefined}
          >
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={demoPrefill?.email}
              placeholder="cba-service-account@acme.test"
              disabled={connectPending}
              required
            />
          </FormField>
          <FormField
            label="API token"
            htmlFor="apiToken"
            error={connectState.status === "field_error" ? connectState.fieldErrors.apiToken : undefined}
          >
            <Input id="apiToken" name="apiToken" type="password" defaultValue={demoPrefill?.apiToken} disabled={connectPending} required />
          </FormField>

          {connectState.status === "error" ? <ErrorBanner error={connectState.error} /> : null}

          <Button type="submit" pending={connectPending}>
            Connect Jira
          </Button>
        </form>
      ) : (
        <div className="space-y-stack-md">
          <div className="grid gap-stack-sm sm:grid-cols-3">
            <StatCard label="Last sync" value={formatTimestamp(status?.lastSyncAt ?? null)} />
            {syncState.status === "success" ? (
              <>
                <StatCard label="Created / updated" value={`${syncState.result.itemsCreated} / ${syncState.result.itemsUpdated}`} />
                <StatCard label="Unchanged" value={syncState.result.itemsUnchanged} />
              </>
            ) : null}
          </div>

          {syncState.status === "success" ? (
            <Banner>
              Sync {syncState.result.status === "succeeded" ? "completed" : syncState.result.status}:{" "}
              {syncState.result.itemsCreated} created, {syncState.result.itemsUpdated} updated,{" "}
              {syncState.result.itemsUnchanged} unchanged.
            </Banner>
          ) : null}

          {syncState.status === "error" ? <ErrorBanner error={syncState.error} /> : null}
          {disconnectState.status === "error" ? <ErrorBanner error={disconnectState.error} /> : null}

          <form action={syncAction} className="flex flex-wrap items-end gap-stack-sm">
            <FormField label="Project key (optional)" htmlFor="projectKey" className="mb-0">
              <Input id="projectKey" name="projectKey" placeholder="CBA" disabled={syncPending} />
            </FormField>
            <Button type="submit" pending={syncPending}>
              Sync now
            </Button>
          </form>

          <form
            action={disconnectAction}
            onSubmit={(event) => {
              if (!confirmingDisconnect) {
                event.preventDefault();
                setConfirmingDisconnect(true);
              }
            }}
          >
            <Button type="submit" variant="danger" pending={disconnectPending}>
              {confirmingDisconnect ? "Confirm disconnect" : "Disconnect"}
            </Button>
            {confirmingDisconnect ? (
              <button
                type="button"
                onClick={() => setConfirmingDisconnect(false)}
                className="ml-3 font-plan-sans text-body-sm text-on-surface-variant underline-offset-4 hover:underline"
              >
                Cancel
              </button>
            ) : null}
          </form>
        </div>
      )}

      {hasConnectionRow ? (
        <div className="mt-stack-lg border-t border-outline-variant pt-stack-md">
          <h3 className="font-plan-sans text-body-sm font-semibold text-on-surface">
            Delete imported Jira data
          </h3>
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
            {DELETION_COPY.jiraData} This does not disconnect Jira; you can
            re-sync afterward.
          </p>
          <p className="mt-1 mb-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
            {DELETION_COPY.backups}
          </p>

          {deleteDataState.status === "success" ? (
            <Banner>
              Deleted {deleteDataState.workItemsDeleted} imported item
              {deleteDataState.workItemsDeleted === 1 ? "" : "s"} and{" "}
              {deleteDataState.syncRunsDeleted} sync record
              {deleteDataState.syncRunsDeleted === 1 ? "" : "s"}.
            </Banner>
          ) : null}
          {deleteDataState.status === "error" ? (
            <ErrorBanner error={deleteDataState.error} />
          ) : null}

          <form
            action={deleteDataAction}
            onSubmit={(event) => {
              if (!confirmingDeleteData) {
                event.preventDefault();
                setConfirmingDeleteData(true);
              }
            }}
          >
            <Button type="submit" variant="danger" pending={deleteDataPending}>
              {confirmingDeleteData
                ? "Confirm delete imported data"
                : "Delete imported data"}
            </Button>
            {confirmingDeleteData ? (
              <button
                type="button"
                onClick={() => setConfirmingDeleteData(false)}
                className="ml-3 font-plan-sans text-body-sm text-on-surface-variant underline-offset-4 hover:underline"
              >
                Cancel
              </button>
            ) : null}
          </form>
        </div>
      ) : null}
    </Panel>
  );
}
