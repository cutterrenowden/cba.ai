import Link from "next/link";
import type { AnalysisResponse, PublicExecutionPlan } from "@cba/contracts";

import { Panel } from "@/components/planning/ui";
import { formatUsd } from "../format";
import { correctLegacyAssumption } from "./item-names";

/**
 * The honest replacement for a numeric confidence score (rescue pass 2):
 * instead of an uncalibrated 0.7x decimal, name each MATERIAL unknown, the
 * assumption standing in for it, its effect where the payload carries a
 * real number, and the action that resolves it. Entries render only when
 * the underlying condition is true for THIS analysis; nothing here is a
 * generic disclaimer, and no figure is invented.
 */

interface UncertaintyEntry {
  key: string;
  unknown: string;
  assumption?: string;
  effect?: string;
  resolve?: { href: string; label: string };
}

const IMPACT_WORDS: Record<string, string> = {
  // "feasibility" is engine vocabulary (pass-3 banned-term audit).
  feasibility: "whether a plan is possible",
  timeline: "timeline",
  cost: "cost",
  staffing: "staffing",
  review_capacity: "review capacity",
  dependencies: "task order",
  scope: "scope",
  policy: "policy",
  ranking: "plan ranking",
};

export function WhatRemainsUncertain({
  analysis,
  recommendedPlan,
}: {
  analysis: AnalysisResponse;
  recommendedPlan: PublicExecutionPlan | null;
}) {
  const entries: UncertaintyEntry[] = [];
  const questions = analysis.questions ?? [];
  const answeredIds = new Set((analysis.answers ?? []).map((a) => a.questionId));
  const evidence = analysis.evidence;

  const defaulted = evidence?.effortSources.defaulted ?? 0;
  if (defaulted > 0) {
    const estimatesQuestion = questions.find((q) => q.kind === "estimates");
    entries.push({
      key: "estimates",
      unknown: `${defaulted} work item${defaulted === 1 ? " has" : "s have"} no effort estimate.`,
      assumption:
        estimatesQuestion?.currentAssumption ??
        "A default effort with a widened range stands in for each.",
      effect: "Cost and timeline scale directly with these estimates.",
      resolve: { href: "#planning-questions", label: "Answer the estimates question below" },
    });
  }

  if (evidence?.reviewCapacityDeclared === false) {
    const hasReviewQuestion = questions.some(
      (q) => q.kind === "review_capacity" && !answeredIds.has(q.id),
    );
    entries.push({
      key: "review-capacity",
      unknown: "Weekly review capacity has not been declared.",
      assumption:
        "Reviews are assumed to consume general engineering time; the reviewer-capacity check is disabled.",
      effect: "How much AI-assisted output the team can absorb cannot be verified.",
      resolve: hasReviewQuestion
        ? { href: "#planning-questions", label: "Declare review capacity below" }
        : { href: "/planning/context", label: "Declare review capacity in company context" },
    });
  }

  const reworkAssumption = analysis.assumptions.find((a) =>
    a.text.startsWith("Rework probability"),
  );
  if (reworkAssumption) {
    entries.push({
      key: "rework",
      unknown: "How much delivered work will need rework.",
      assumption: correctLegacyAssumption(reworkAssumption.text),
      effect:
        recommendedPlan && recommendedPlan.cost.rework.expected > 0
          ? `Expected rework on the recommended plan: ${formatUsd(recommendedPlan.cost.rework.expected)} (already included in its total).`
          : undefined,
      resolve: {
        href: "/planning/context",
        label: "Confirm or change the rework setting in company context",
      },
    });
  }

  if (evidence && !evidence.calibration.calibrated) {
    entries.push({
      key: "calibration",
      unknown: "How your team's actuals compare with these forecasts.",
      assumption:
        "Ranges reflect estimate spread only — they are not yet calibrated against logged outcomes.",
      resolve: { href: "/planning/calibration", label: "Log outcomes to start calibrating" },
    });
  }

  // One more open question, only if it is genuinely material and not
  // already covered above (estimates and review capacity have entries).
  const nextQuestion = questions.find(
    (q) =>
      !answeredIds.has(q.id) &&
      q.kind !== "estimates" &&
      q.kind !== "review_capacity" &&
      q.priority >= 50,
  );
  if (nextQuestion) {
    const impacts = nextQuestion.impact
      .map((impact) => IMPACT_WORDS[impact] ?? null)
      .filter((word): word is string => word !== null);
    entries.push({
      key: `question-${nextQuestion.id}`,
      unknown: nextQuestion.question,
      assumption: nextQuestion.currentAssumption,
      effect: impacts.length > 0 ? `Affects ${impacts.join(", ")}.` : undefined,
      resolve: { href: "#planning-questions", label: "Answer below" },
    });
  }

  // At most 3 entries visible by default (pass-3 deletion-first); the rest
  // sit behind a disclosure rather than being dropped.
  const shown = entries.slice(0, 3);
  const overflow = entries.slice(3, 5);
  if (shown.length === 0) return null;

  return (
    <Panel title="What remains uncertain">
      <ul className="flex flex-col gap-stack-sm">
        {shown.map((entry) => (
          <UncertaintyItem key={entry.key} entry={entry} />
        ))}
      </ul>
      {overflow.length > 0 ? (
        <details className="mt-stack-sm">
          <summary className="inline-flex cursor-pointer rounded-plan font-plan-sans text-body-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            More unknowns ({overflow.length})
          </summary>
          <ul className="mt-stack-sm flex flex-col gap-stack-sm">
            {overflow.map((entry) => (
              <UncertaintyItem key={entry.key} entry={entry} />
            ))}
          </ul>
        </details>
      ) : null}
    </Panel>
  );
}

function UncertaintyItem({ entry }: { entry: UncertaintyEntry }) {
  return (
    <li>
      <p className="font-plan-sans text-body-sm font-medium text-on-surface">
        {entry.unknown}
      </p>
      {entry.assumption ? (
        <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
          Assumed for now: {entry.assumption}
        </p>
      ) : null}
      {entry.effect ? (
        <p className="mt-0.5 font-plan-sans text-body-sm text-on-surface-variant">
          Effect: {entry.effect}
        </p>
      ) : null}
      {entry.resolve ? (
        <Link
          href={entry.resolve.href}
          className="mt-0.5 inline-block rounded-plan font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          {entry.resolve.label}
        </Link>
      ) : null}
    </li>
  );
}
