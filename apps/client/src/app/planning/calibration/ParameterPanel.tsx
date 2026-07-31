"use client";

import { useActionState } from "react";
import type { CalibrationOverview, CalibrationParameterView } from "@cba/contracts";

import {
  Banner,
  Button,
  DataTable,
  ErrorBanner,
  Input,
  Panel,
  type DataTableColumn,
} from "@/components/planning/ui";

import { initialParameterActionState } from "./action-state";
import { decideParameterAction, proposeParameterAction } from "./actions";

/**
 * The effort-correction parameter surface: the ONLY route by which a
 * learned coefficient reaches future analyses. Proposals are computed
 * deterministically from logged outcomes; the buttons here record human
 * judgment (propose = logOutcomes, approve/reject/rollback = admin) and
 * never invent values.
 */

const STATUS_LABELS: Record<CalibrationParameterView["status"], string> = {
  proposed: "Proposed",
  approved: "Approved",
  rejected: "Rejected",
  superseded: "Superseded",
  rolled_back: "Rolled back",
};

function formatFactor(value: number): string {
  return `${(Math.round(value * 100) / 100).toFixed(2)}x`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Attribution for who recorded the proposal. `proposedBy` is an additive
 * contract field landing in parallel; the safe access keeps this compiling
 * either way, and legacy rows (no field) render nothing.
 */
function proposedByName(parameter: CalibrationParameterView): string | null {
  const proposedBy = (parameter as { proposedBy?: { name?: unknown } | null }).proposedBy;
  return proposedBy && typeof proposedBy.name === "string" ? proposedBy.name : null;
}

function evidenceLine(parameter: CalibrationParameterView): string {
  const { evidence } = parameter;
  const median =
    evidence.medianRatio === null ? "median ratio unavailable" : `median ratio ${formatFactor(evidence.medianRatio)}`;
  const signs = `${evidence.signCounts.above} outcome(s) over forecast, ${evidence.signCounts.below} under`;
  const clamp = evidence.clampApplied
    ? "; the proposed value was clamped to the allowed correction range"
    : "";
  return `Evidence: ${median}; ${signs}${clamp}.`;
}

export function ParameterPanel({
  currentParameter,
  proposalCandidate,
  parameterHistory,
  canPropose,
  canDecide,
}: {
  currentParameter: CalibrationParameterView | null;
  proposalCandidate: CalibrationOverview["proposalCandidate"];
  parameterHistory: CalibrationParameterView[];
  /** logOutcomes: may record the deterministic proposal. */
  canPropose: boolean;
  /** adminSettings: may approve, reject, or roll back. */
  canDecide: boolean;
}) {
  const [proposeState, proposeFormAction, proposePending] = useActionState(
    proposeParameterAction,
    initialParameterActionState,
  );
  const [decideState, decideFormAction, decidePending] = useActionState(
    decideParameterAction,
    initialParameterActionState,
  );

  const pendingProposal = parameterHistory.find((p) => p.status === "proposed") ?? null;

  const historyColumns: DataTableColumn<CalibrationParameterView>[] = [
    { header: "Version", cell: (row) => `v${row.version}` },
    {
      header: "Value",
      cell: (row) => formatFactor(row.appliedValue ?? row.proposedValue),
    },
    { header: "Status", cell: (row) => STATUS_LABELS[row.status] },
    { header: "Samples", cell: (row) => row.sampleCount },
    {
      // Empty (not an em dash) for legacy rows stored before attribution.
      header: "Proposed by",
      cell: (row) => proposedByName(row),
    },
    {
      header: "Decided by / at",
      cell: (row) =>
        row.decidedBy ? `${row.decidedBy.name} · ${formatDate(row.decidedAt)}` : "—",
    },
  ];

  return (
    <Panel title="Effort correction parameter">
      <p className="mb-stack-md font-plan-sans text-body-sm text-on-surface-variant">
        The one learned coefficient. Its value is computed from logged
        outcomes; it applies to future analyses only after a human approves
        it, and it can be rolled back.
      </p>

      {proposeState.status === "success" ? <Banner>{proposeState.message}</Banner> : null}
      {proposeState.formError ? <ErrorBanner error={proposeState.formError} /> : null}
      {decideState.status === "success" ? <Banner>{decideState.message}</Banner> : null}
      {decideState.formError ? <ErrorBanner error={decideState.formError} /> : null}

      <div className="mb-stack-md rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3">
        <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
          Currently applied
        </p>
        {currentParameter ? (
          <div className="mt-1 flex flex-col gap-stack-sm">
            <p className="font-plan-sans text-body-md text-on-surface">
              {formatFactor(currentParameter.appliedValue ?? currentParameter.proposedValue)} —
              v{currentParameter.version}, computed from {currentParameter.sampleCount} logged
              outcome(s)
              {currentParameter.decidedBy
                ? `, approved by ${currentParameter.decidedBy.name} on ${formatDate(currentParameter.decidedAt)}`
                : ""}
              .
            </p>
            {canDecide ? (
              <form action={decideFormAction} className="flex flex-wrap items-center gap-stack-sm">
                <input type="hidden" name="action" value="rollback" />
                <Input
                  name="reason"
                  aria-label="Rollback reason (optional)"
                  placeholder="Reason (optional)"
                  maxLength={2000}
                  className="max-w-xs"
                />
                <Button type="submit" variant="danger" pending={decidePending}>
                  Roll back
                </Button>
              </form>
            ) : null}
          </div>
        ) : (
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface">
            No approved parameter — analyses run with uncorrected estimates.
          </p>
        )}
      </div>

      {pendingProposal ? (
        <div className="mb-stack-md rounded-plan-lg border border-gold/50 bg-surface-container-low px-4 py-3">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Pending proposal
          </p>
          <p className="mt-1 font-plan-sans text-body-md text-on-surface">
            {formatFactor(pendingProposal.proposedValue)} (v{pendingProposal.version}), computed
            from {pendingProposal.sampleCount} logged outcome(s), proposed{" "}
            {formatDate(pendingProposal.proposedAt)}
            {proposedByName(pendingProposal)
              ? ` by ${proposedByName(pendingProposal)}`
              : ""}
            .
          </p>
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
            {evidenceLine(pendingProposal)}
          </p>
          {canDecide ? (
            <div className="mt-stack-sm flex flex-wrap items-center gap-stack-sm">
              <form action={decideFormAction}>
                <input type="hidden" name="action" value="approve" />
                <input type="hidden" name="parameterId" value={pendingProposal.id} />
                <Button type="submit" variant="primary" pending={decidePending}>
                  Approve
                </Button>
              </form>
              <form action={decideFormAction} className="flex flex-wrap items-center gap-stack-sm">
                <input type="hidden" name="action" value="reject" />
                <input type="hidden" name="parameterId" value={pendingProposal.id} />
                <Input
                  name="reason"
                  aria-label="Rejection reason (optional)"
                  placeholder="Reason (optional)"
                  maxLength={2000}
                  className="max-w-xs"
                />
                <Button type="submit" variant="danger" pending={decidePending}>
                  Reject
                </Button>
              </form>
            </div>
          ) : (
            <p className="mt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
              Awaiting an admin decision. Nothing is applied until then.
            </p>
          )}
        </div>
      ) : proposalCandidate ? (
        <div className="mb-stack-md rounded-plan-lg border border-outline-variant bg-surface-container-low px-4 py-3">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
            Proposal candidate
          </p>
          <p className="mt-1 font-plan-sans text-body-md text-on-surface">
            {formatFactor(proposalCandidate.value)}, from {proposalCandidate.sampleCount} comparable
            outcome(s).
          </p>
          <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
            {proposalCandidate.basis}
          </p>
          {proposalCandidate.eligible && canPropose ? (
            <form action={proposeFormAction} className="mt-stack-sm">
              <Button type="submit" variant="secondary" pending={proposePending}>
                Propose
              </Button>
            </form>
          ) : null}
        </div>
      ) : (
        <p className="mb-stack-md font-plan-sans text-body-sm text-on-surface-variant">
          No proposal candidate yet — it appears once comparable outcomes with
          both a forecast and actual hours are logged.
        </p>
      )}

      <h3 className="mb-stack-sm font-plan-sans text-body-md font-semibold text-on-surface">
        Parameter history
      </h3>
      <DataTable
        columns={historyColumns}
        rows={parameterHistory}
        rowKey={(row) => row.id}
        emptyMessage="No parameter versions yet."
      />
    </Panel>
  );
}
