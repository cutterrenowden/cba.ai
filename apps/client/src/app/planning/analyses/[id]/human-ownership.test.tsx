// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type AnalysisResponse,
  type PublicExecutionPlan,
} from "@cba/contracts";

import {
  humanOwnedByReason,
  humanOwnershipEvidenceNote,
  humanOwnershipPhrase,
  humanOwnershipReasonFor,
} from "./human-ownership";
import { OutcomeSummary } from "./OutcomeSummary";
import { ScenarioCandidateCard } from "./ScenarioCandidateCard";

/**
 * ONE reason per item, rendered identically on every surface.
 *
 * THE DEFECT (evaluator: VP): on a recommended AI-heavy plan the hero said
 * two security-labeled items stayed human because they were "a poor fit for
 * AI generation", the evidence section said they stayed human "under the AI
 * usage policy", and the recommended card carried no policy disclosure at
 * all. Each surface derived the reason for itself; the card and the hero
 * read `policyReroutedPacketIds`, which is EMPTY for a restricted item that
 * also scores low on AI suitability — precisely those items.
 */

function analysis(): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data);
}

/**
 * The evaluator's shape: an AI-heavy plan (agents do most of the work) whose
 * security-labeled item — PORT-101, the fixture's only entirely human-owned
 * item — is human-owned under policy, with NO policy reroute recorded,
 * because the profiler also rated it a poor AI fit.
 */
function aiHeavyPlan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  const base = analysis().scenarioSet.candidates.find((c) => c.id === "ai_heavy@1")!;
  return {
    ...base,
    policyReroutedPacketIds: [],
    humanOwnershipReasons: { "PORT-101": "policy_restricted" },
    ...overrides,
  };
}

const ITEM_TITLES = {
  "PORT-101": "Auth migration",
  "PORT-102": "Billing portal",
  "PORT-103": "Usage dashboard",
};

/** The one phrase all three surfaces must print for a policy-owned item. */
const POLICY_REASON = humanOwnershipPhrase("policy_restricted");

describe("one canonical human-ownership reason across every surface", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("the engine's reason is what the hero prints", () => {
    render(
      <OutcomeSummary
        analysis={analysis()}
        plan={aiHeavyPlan()}
        capacityReviewHoursPerWeek={null}
        itemTitles={ITEM_TITLES}
      />,
    );
    expect(
      screen.getByText(new RegExp(`“Auth migration” — ${POLICY_REASON}`)),
    ).toBeInTheDocument();
    // ...and never the other reason for the same item.
    expect(screen.queryByText(/poor fit for AI generation/)).not.toBeInTheDocument();
  });

  it("...the same reason the plan card prints", () => {
    render(
      <ScenarioCandidateCard
        plan={aiHeavyPlan()}
        named={{}}
        recommended
        itemTitles={ITEM_TITLES}
      />,
    );
    expect(
      screen.getByText(new RegExp(`Kept human-owned under the AI usage policy:.*Auth migration`)),
    ).toBeInTheDocument();
  });

  it("...and the same reason the evidence section prints", () => {
    const note = humanOwnershipEvidenceNote(aiHeavyPlan(), "PORT-101");
    expect(note).toContain(POLICY_REASON);
    expect(note).toMatch(/^On the recommended plan: /);
  });

  it("the recommended card carries the policy disclosure on an AI-heavy plan", () => {
    // The reported hole: agents do the most work here, `policyReroutedPacketIds`
    // is empty, and the governance disclosure vanished from the one card the
    // customer is being asked to approve.
    const plan = aiHeavyPlan();
    expect(plan.policyReroutedPacketIds).toEqual([]);
    expect(plan.assignments.filter((a) => a.executionMode === "ai_generation").length)
      .toBeGreaterThan(0);

    render(
      <ScenarioCandidateCard plan={plan} named={{}} recommended itemTitles={ITEM_TITLES} />,
    );
    expect(screen.getByText(/Kept human-owned under the AI usage policy/)).toBeInTheDocument();
    expect(screen.getByText(/security-sensitive work is not assigned to AI/)).toBeInTheDocument();
  });

  it("says suitability where suitability is the reason, and never claims policy", () => {
    const plan = aiHeavyPlan({ humanOwnershipReasons: { "PORT-101": "low_ai_suitability" } });
    render(
      <ScenarioCandidateCard plan={plan} named={{}} recommended itemTitles={ITEM_TITLES} />,
    );
    expect(screen.queryByText(/Kept human-owned under the AI usage policy/)).not.toBeInTheDocument();
    expect(humanOwnershipEvidenceNote(plan, "PORT-101")).toContain(
      "kept human-owned because it is a poor fit for AI generation",
    );
  });

  it("an item with an AI share has no human-ownership reason at all", () => {
    const plan = aiHeavyPlan();
    expect(humanOwnershipReasonFor(plan, "PORT-102")).toBeNull();
    expect(humanOwnershipEvidenceNote(plan, "PORT-102")).toMatch(
      /implemented with AI assistance under human review/,
    );
  });

  it("legacy payloads fall back to the reroute list rather than inventing a reason", () => {
    const legacy = aiHeavyPlan({
      humanOwnershipReasons: undefined,
      policyReroutedPacketIds: ["PORT-101"],
    });
    expect(humanOwnedByReason(legacy)).toEqual({
      policy_restricted: ["PORT-101"],
      low_ai_suitability: [],
    });
    const noReroute = aiHeavyPlan({
      humanOwnershipReasons: undefined,
      policyReroutedPacketIds: [],
    });
    expect(humanOwnedByReason(noReroute)).toEqual({
      policy_restricted: [],
      low_ai_suitability: ["PORT-101"],
    });
  });

  it("an all-human plan answers no 'why not AI?' question", () => {
    const allHuman = analysis().scenarioSet.candidates.find((c) => c.id === "engineer_only@1")!;
    expect(humanOwnershipReasonFor(allHuman, "PORT-101")).toBeNull();
    expect(humanOwnedByReason(allHuman)).toEqual({
      policy_restricted: [],
      low_ai_suitability: [],
    });
  });
});
