import type { ReactNode } from "react";
import { allocateWholeDollars } from "@cba/api";
import type { PublicExecutionPlan, PublicPlanPhase } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";
import { formatUsd, workingDaysFromWeeks } from "../format";
import { itemLabel } from "./item-names";
import { phaseParallelFlags } from "./phase-sequence";

/**
 * Phase-by-phase timeline: one row per derived phase — name, readable week
 * window, owners, AI/review notes, phase cost, risks, and a parallel-work
 * marker — with the per-phase item list behind a disclosure. Phase costs are
 * engine-reconciled to the plan total; the footer states the re-added sum so
 * the reconciliation is visible.
 *
 * `intro` carries the plan-level owners-and-AI statement (rendered by
 * `OwnersAndAiResponsibilities`), so the page reads timeline → who owns it →
 * what it costs per phase in one section rather than three.
 *
 * A risk marker that is true of EVERY phase is stated once in the footer
 * instead of on every row: four identical "on the critical path" chips
 * carried no information a reader could act on, and they were among the most
 * repeated words on the page.
 *
 * Renders nothing for plans without derived phases (pre-1.9.0 payloads).
 */

/**
 * "Weeks 1–3" from raw week offsets, on the working-time rule (a week is 5
 * working days; round once to whole days, then derive week numbers). A
 * phase starting at week offset 0 is "Week 1".
 */
export function phaseWindow(startWeek: number, finishWeek: number): string {
  const startDay = workingDaysFromWeeks(startWeek);
  const finishDay = workingDaysFromWeeks(finishWeek);
  const first = Math.floor(startDay / 5) + 1;
  const last = Math.max(first, Math.ceil(finishDay / 5));
  return first === last ? `Week ${first}` : `Weeks ${first}–${last}`;
}

function RiskChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-plan-xl border border-gold/50 px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-gold">
      {label}
    </span>
  );
}

function PhaseRow({
  phase,
  cost,
  itemTitles,
  aiPacketIds,
  runsInParallel,
  sharedRisks,
  ownersAreUniform,
}: {
  phase: PublicPlanPhase;
  /** Whole-dollar display cost, reconciled across phases to the total. */
  cost: number;
  itemTitles: Record<string, string>;
  /** Packet ids executed by AI in this plan (for per-item tags). */
  aiPacketIds: Set<string>;
  /** Risks every phase carries — stated once in the footer, not per row. */
  sharedRisks: ReadonlySet<string>;
  /**
   * True when every phase has the same owners, so the plan-level statement
   * above already names them and repeating them on four rows says nothing.
   */
  ownersAreUniform: boolean;
  /**
   * From the shared `phaseParallelFlags` — the same value the hero's
   * "Then: …" sentence uses, so the two surfaces cannot disagree about the
   * same phase (evaluator panel: designer, VP).
   */
  runsInParallel: boolean;
}) {
  return (
    <li className="border-t border-outline-variant/40 py-stack-sm first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline gap-x-stack-sm gap-y-1">
        <span className="font-plan-sans text-body-md font-semibold text-on-surface">
          {phase.index + 1}. {phase.name}
        </span>
        <span className="font-plan-sans text-body-sm text-on-surface-variant">
          {phaseWindow(phase.startWeek, phase.finishWeek)}
        </span>
        <span className="ml-auto font-plan-sans text-body-md text-on-surface">
          {formatUsd(cost)}
        </span>
      </div>
      {runsInParallel ? (
        <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
          Runs in parallel with the previous phase.
        </p>
      ) : null}
      <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
        {!ownersAreUniform && phase.humanRoles.length > 0
          ? `Owners: ${phase.humanRoles.join(", ")}.`
          : null}
        {phase.aiAssisted && phase.aiNote ? ` ${phase.aiNote}.` : null}
        {/* "Review by Staff engineer" beneath "Owners: Staff engineer" is
            the same person twice. It stays whenever the reviewer is someone
            the owners line does not already name. */}
        {phase.reviewNote && !phase.humanRoles.some((role) => phase.reviewNote!.includes(role))
          ? ` ${phase.reviewNote}.`
          : null}
      </p>
      {phase.risks.some((risk) => !sharedRisks.has(risk)) ? (
        <p className="mt-1 flex flex-wrap gap-1.5">
          {phase.risks
            .filter((risk) => !sharedRisks.has(risk))
            .map((risk) => (
              <RiskChip key={risk} label={risk} />
            ))}
        </p>
      ) : null}
      <details className="mt-1">
        <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
          Items in this phase ({phase.packetIds.length})
        </summary>
        <ul className="mt-1 flex flex-col gap-0.5 border-l border-outline-variant/60 pl-3">
          {phase.packetIds.map((id) => (
            <li key={id} className="font-plan-sans text-body-sm text-on-surface-variant">
              {itemLabel(id, itemTitles)} ·{" "}
              {aiPacketIds.has(id) ? "AI-assisted, human-reviewed" : "Human-built"}
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

export function PhaseTimeline({
  plan,
  itemTitles = {},
  intro,
}: {
  plan: PublicExecutionPlan;
  /** Item key → title, so phase items are named, not coded. */
  itemTitles?: Record<string, string>;
  /** Plan-level owners and AI responsibilities, above the phase rows. */
  intro?: ReactNode;
}) {
  const phases = plan.phases ?? [];
  if (phases.length === 0) return null;

  // Whole-dollar phase costs that re-add to the displayed plan total
  // (largest-remainder, mirroring the cost-breakdown table's rule).
  const displayCosts = allocateWholeDollars(
    phases.map((phase) => phase.cost.expected),
    plan.cost.total.expected,
  );
  const displayTotal = displayCosts.reduce((sum, value) => sum + value, 0);

  const aiPacketIds = new Set(
    plan.assignments.filter((a) => a.executionMode === "ai_generation").map((a) => a.packetId),
  );
  const parallel = phaseParallelFlags(phases);

  // A marker every phase carries distinguishes nothing between them; it is a
  // fact about the plan, so it is stated once as one.
  const ownerKey = (phase: PublicPlanPhase) => [...phase.humanRoles].sort().join("|");
  const ownersAreUniform =
    intro !== undefined && phases.every((phase) => ownerKey(phase) === ownerKey(phases[0]));

  const sharedRisks = new Set(
    phases.length > 1
      ? phases[0].risks.filter((risk) => phases.every((phase) => phase.risks.includes(risk)))
      : [],
  );

  return (
    <Panel title="Phase-by-phase timeline">
      {intro}
      <ul className="flex flex-col">
        {phases.map((phase, index) => (
          <PhaseRow
            key={phase.index}
            phase={phase}
            cost={displayCosts[index]}
            itemTitles={itemTitles}
            aiPacketIds={aiPacketIds}
            runsInParallel={parallel[index]}
            sharedRisks={sharedRisks}
            ownersAreUniform={ownersAreUniform}
          />
        ))}
      </ul>
      <p className="mt-stack-sm border-t border-outline-variant/60 pt-stack-sm font-plan-sans text-body-sm text-on-surface-variant">
        Phase costs sum to the plan total: {formatUsd(displayTotal)} expected.
        {sharedRisks.size > 0
          ? ` Every phase above: ${[...sharedRisks].join("; ").toLowerCase()}.`
          : ""}
      </p>
    </Panel>
  );
}
