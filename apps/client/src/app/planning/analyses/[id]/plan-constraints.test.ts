import { AnalysisResponseSchema, loadFixture, type PublicExecutionPlan } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import {
  blockingConstraints,
  hasPolicyBlock,
  planAdjustmentStatus,
  planConstraints,
  remainingWarnings,
} from "./plan-constraints";

type Rejection = PublicExecutionPlan["rejectionReasons"][number];

function basePlan(): PublicExecutionPlan {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data).scenarioSet.candidates[0];
}

function plan(overrides: Partial<PublicExecutionPlan> = {}): PublicExecutionPlan {
  return { ...basePlan(), rejectionReasons: [], warnings: [], ...overrides };
}

const DEADLINE: Rejection = {
  code: "DEADLINE_EXCEEDED",
  message: "Expected duration 12.8 weeks exceeds the 12-week deadline.",
  bindingConstraint: "deadline",
};

const MENTOR: Rejection = {
  code: "MENTOR_CAPACITY_EXCEEDED",
  message: "Plan needs 8 mentor h/wk but only 6.4 are available.",
  bindingConstraint: "mentor hours per week",
};

const INTERNS: Rejection = {
  code: "TOO_MANY_INTERNS",
  message: "Plan staffs 2 intern(s) but capacity supports at most 1.",
  bindingConstraint: "mentor capacity",
};

const AI_POLICY: Rejection = {
  code: "AI_ON_SECURITY_SENSITIVE",
  message:
    "Packet ITEM-2 is medium-sensitivity and assigned to AI implementation; company policy does not allow this.",
  bindingConstraint: "AI usage policy (security sensitivity)",
};

describe("planAdjustmentStatus", () => {
  it("maps deadline and budget overruns to Outside target", () => {
    expect(planAdjustmentStatus(planConstraints(plan({ rejectionReasons: [DEADLINE] })))).toBe(
      "Outside target",
    );
    expect(
      planAdjustmentStatus(
        planConstraints(
          plan({
            rejectionReasons: [
              {
                code: "BUDGET_EXCEEDED",
                message: "Expected cost $19683.95 exceeds the $15000 budget.",
                bindingConstraint: "budget",
              },
            ],
          }),
        ),
      ),
    ).toBe("Outside target");
  });

  it("maps mentor and intern capacity reasons to Capacity constrained", () => {
    expect(
      planAdjustmentStatus(planConstraints(plan({ rejectionReasons: [INTERNS, MENTOR] }))),
    ).toBe("Capacity constrained");
  });

  it("maps AI security-policy violations to Blocked by policy", () => {
    const constraints = planConstraints(plan({ rejectionReasons: [AI_POLICY] }));
    expect(planAdjustmentStatus(constraints)).toBe("Blocked by policy");
    expect(hasPolicyBlock(constraints)).toBe(true);
  });

  it("maps mixed constraint categories to Needs adjustment", () => {
    const constraints = planConstraints(plan({ rejectionReasons: [DEADLINE, AI_POLICY] }));
    expect(planAdjustmentStatus(constraints)).toBe("Needs adjustment");
    // The policy block still drives the severe accent.
    expect(hasPolicyBlock(constraints)).toBe(true);
  });
});

describe("plain-language constraint mapping", () => {
  it("explains a deadline overrun using the structured values", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [DEADLINE] }));
    expect(constraint.title).toBe("Deadline exceeds target");
    expect(constraint.detail).toBe(
      "Expected duration is 12.8 weeks, which is 0.8 weeks beyond the current 12-week target.",
    );
  });

  it("computes the mentor-hour shortfall when both values are available", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [MENTOR] }));
    expect(constraint.title).toBe("Mentor capacity exceeded");
    expect(constraint.detail).toBe(
      "This plan requires 8 mentor hours per week, but only 6.4 hours are available. 1.6 additional mentor hours per week would be required.",
    );
  });

  it("explains intern capacity in team terms", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [INTERNS] }));
    expect(constraint.detail).toBe(
      "This plan requires 2 interns, but the current team can support at most 1.",
    );
  });

  it("names the affected packet and sensitivity for a policy block", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [AI_POLICY] }));
    expect(constraint.title).toBe("Company policy blocks AI for this work");
    expect(constraint.detail).toBe(
      "ITEM-2 is classified as medium sensitivity, and the current company policy does not allow this work to be assigned to AI.",
    );
  });

  it("falls back to the engine message when values cannot be parsed", () => {
    const [constraint] = planConstraints(
      plan({
        rejectionReasons: [{ ...DEADLINE, message: "Deadline missed for unspecified reasons." }],
      }),
    );
    expect(constraint.detail).toBe("Deadline missed for unspecified reasons.");
  });

  it("keeps raw codes out of the plain-language fields", () => {
    const constraints = planConstraints(plan({ rejectionReasons: [DEADLINE, AI_POLICY] }));
    for (const constraint of constraints) {
      expect(`${constraint.title} ${constraint.detail}`).not.toMatch(/_EXCEEDED|_SENSITIVE/);
      expect(constraint.technical.code).toMatch(/^[A-Z_]+$/);
      expect(constraint.technical.bindingConstraint).toBeTruthy();
    }
  });
});

describe("corrective guidance", () => {
  it("suggests actions the product actually supports", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [MENTOR] }));
    expect(constraint.guidance.length).toBeGreaterThan(0);
    expect(constraint.guidanceHref).toEqual({
      href: "/planning/capacity",
      label: "Open capacity board",
    });
  });

  it("never suggests weakening a policy to make a plan pass", () => {
    const [constraint] = planConstraints(plan({ rejectionReasons: [AI_POLICY] }));
    const text = constraint.guidance.join(" ");
    expect(text).not.toMatch(/bypass|override|disable|weaken|ignore/i);
    expect(text).toContain("Assign the affected work to an employee or contractor.");
  });

  it("omits guidance when no supported corrective direction exists", () => {
    const [constraint] = planConstraints(
      plan({
        rejectionReasons: [
          {
            code: "PROHIBITED_DATA",
            message: "Prohibited data (protected traits or proxies) detected in the planning input.",
            bindingConstraint: "prohibited-data policy",
          },
        ],
      }),
    );
    expect(constraint.guidance).toEqual([]);
    expect(constraint.guidanceHref).toBeUndefined();
  });
});

describe("deduplication", () => {
  it("keeps genuinely distinct constraints separate", () => {
    const constraints = planConstraints(
      plan({ rejectionReasons: [INTERNS, MENTOR, DEADLINE] }),
    );
    expect(constraints).toHaveLength(3);
    expect(constraints.map((constraint) => constraint.technical.code)).toEqual([
      "TOO_MANY_INTERNS",
      "MENTOR_CAPACITY_EXCEEDED",
      "DEADLINE_EXCEEDED",
    ]);
  });

  it("drops a generic warning that repeats a structured reason", () => {
    const warning = "Timeline includes resource waits caused by resource contention.";
    const source = plan({ rejectionReasons: [MENTOR], warnings: [warning, "Unrelated note."] });
    const constraints = planConstraints(source);

    expect(constraints).toHaveLength(1);
    expect(remainingWarnings(source, constraints)).toEqual(["Unrelated note."]);
  });

  it("surfaces resource contention when no capacity reason already covers it", () => {
    const source = plan({
      rejectionReasons: [DEADLINE],
      schedule: [{ ...basePlan().schedule[0], waitedForResources: true }],
    });
    const constraints = planConstraints(source);

    expect(constraints.map((constraint) => constraint.technical.code)).toContain(
      "RESOURCE_CONTENTION",
    );
    expect(constraints.at(-1)?.detail).toBe(
      "Some of this plan's timeline includes waiting for shared resources.",
    );
  });

  it("does not let resource contention change the card status or count", () => {
    const contended = {
      schedule: [{ ...basePlan().schedule[0], waitedForResources: true }],
    };
    const deadlineOnly = planConstraints(plan({ rejectionReasons: [DEADLINE], ...contended }));
    const policyOnly = planConstraints(plan({ rejectionReasons: [AI_POLICY], ...contended }));

    // Contention is listed but is not a rejection reason.
    expect(deadlineOnly).toHaveLength(2);
    expect(blockingConstraints(deadlineOnly)).toHaveLength(1);
    expect(planAdjustmentStatus(deadlineOnly)).toBe("Outside target");
    expect(planAdjustmentStatus(policyOnly)).toBe("Blocked by policy");
  });

  it("does not add contention twice when a capacity reason is already present", () => {
    const source = plan({
      rejectionReasons: [MENTOR],
      warnings: ["Timeline includes resource waits."],
      schedule: [{ ...basePlan().schedule[0], waitedForResources: true }],
    });
    const constraints = planConstraints(source);

    expect(constraints).toHaveLength(1);
    expect(remainingWarnings(source, constraints)).toEqual([]);
  });
});
