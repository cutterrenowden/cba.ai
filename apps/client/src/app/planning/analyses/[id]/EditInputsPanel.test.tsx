// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { AnalysisInputsUsed } from "@cba/contracts";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EditInputsPanel } from "./EditInputsPanel";
import type { EditableInputKey, InputSource } from "./input-sources";

/**
 * Evaluator P1, at the component: the panel promises "the values this
 * analysis actually used" and then marked its OWN first option "(current)"
 * for the two fields with no read-side value — so a page headed
 * "RECOMMENDED PLAN — REDUCED SCOPE — 70% SCOPE" showed "Full scope
 * (current)" preselected, and choosing the correct value registered as no
 * change ("Change at least one input before recomputing.").
 */

const recompute = vi.hoisted(() => vi.fn());
vi.mock("./questions-actions", () => ({ editInputsRecomputeAction: recompute }));

function inputsUsed(overrides: Partial<AnalysisInputsUsed> = {}): AnalysisInputsUsed {
  return {
    budgetUsd: null,
    deadlineWeeks: null,
    riskTolerance: "medium",
    scopePct: 1,
    scopeDeclared: false,
    aiToolingAvailable: true,
    aiToolingConfigured: true,
    reviewCapacityHoursPerWeek: 3.2,
    ...overrides,
  };
}

function sources(
  overrides: Partial<Record<EditableInputKey, InputSource>> = {},
): Record<EditableInputKey, InputSource> {
  const plain: InputSource = { kind: "company_settings", fromVersionLabel: null };
  return {
    budgetUsd: plain,
    deadlineWeeks: plain,
    riskTolerance: plain,
    scopePct: plain,
    aiToolingAvailable: plain,
    reviewCapacityHoursPerWeek: plain,
    laborRateMultiplier: plain,
    ...overrides,
  };
}

function panel(used: AnalysisInputsUsed, srcs = sources(), extra = {}) {
  return render(
    <EditInputsPanel analysisId="a1" inputsUsed={used} sources={srcs} {...extra} />,
  );
}

const scope = () => screen.getByLabelText(/Scope to deliver/i) as HTMLSelectElement;
const aiTooling = () => screen.getByLabelText(/AI tooling/i) as HTMLSelectElement;
const submit = () => screen.getByRole("button", { name: /Recompute with these changes/i });

describe("EditInputsPanel", () => {
  beforeEach(() => {
    recompute.mockReset();
    recompute.mockResolvedValue({ ok: true });
    // jsdom does not implement matchMedia; the shared `Spinner` primitive
    // the pending button renders queries prefers-reduced-motion.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    }));
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("preselects the SCOPE this analysis used, not the panel's first option", () => {
    panel(inputsUsed({ scopePct: 0.7, scopeDeclared: true }));
    expect(scope().value).toBe("0.7");
    expect(screen.queryByText(/\(current\)/i)).toBeNull();
  });

  it("preselects the AI-TOOLING value this analysis used", () => {
    panel(inputsUsed({ aiToolingAvailable: false }));
    expect(aiTooling().value).toBe("false");
    expect(screen.getByText(/AI-assisted plans were excluded/i)).toBeInTheDocument();
  });

  it("choosing Full scope from a 70% analysis is a REAL change and is accepted", async () => {
    const user = userEvent.setup();
    panel(inputsUsed({ scopePct: 0.7, scopeDeclared: true }));
    await user.selectOptions(scope(), "1");
    await user.click(submit());
    expect(recompute).toHaveBeenCalledWith("a1", { scopePct: 1 });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("choosing Available from an AI-disabled analysis is a REAL change and is accepted", async () => {
    const user = userEvent.setup();
    panel(inputsUsed({ aiToolingAvailable: false }));
    await user.selectOptions(aiTooling(), "true");
    await user.click(submit());
    expect(recompute).toHaveBeenCalledWith("a1", { aiToolingAvailable: true });
  });

  it("re-picking the value already in force is not a change", async () => {
    const user = userEvent.setup();
    panel(inputsUsed({ scopePct: 0.7, scopeDeclared: true }));
    await user.selectOptions(scope(), "0.7");
    await user.click(submit());
    expect(recompute).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Change at least one input before recomputing.",
    );
  });

  it("surfaces a refused application instead of reporting false success", async () => {
    const user = userEvent.setup();
    recompute.mockResolvedValue({
      ok: false,
      message: "AI tooling cannot be enabled for this analysis — no AI agent resource profile is configured for your workspace.",
    });
    panel(inputsUsed({ aiToolingAvailable: false, aiToolingConfigured: false }));
    await user.selectOptions(aiTooling(), "true");
    await user.click(submit());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no AI agent resource profile is configured/i,
    );
  });

  it("names each value's source instead of the ambiguous word 'current'", () => {
    panel(
      inputsUsed({ budgetUsd: 40_000, scopePct: 0.7, scopeDeclared: true }),
      sources({
        budgetUsd: { kind: "entered_by_customer", fromVersionLabel: null },
        scopePct: { kind: "inherited", fromVersionLabel: "v2" },
        riskTolerance: { kind: "changed_here", fromVersionLabel: null },
      }),
    );
    expect(
      screen.getByText(/Used by this analysis — entered by you when you submitted it/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Used by this analysis — carried forward from v2/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Used by this analysis — changed on this version/i),
    ).toBeInTheDocument();
  });

  it("shows a workspace default as CONTEXT, never as the value in force", () => {
    panel(inputsUsed({ reviewCapacityHoursPerWeek: 12 }), sources(), {
      workspaceDefaults: { reviewCapacityHoursPerWeek: 3.2 },
    });
    expect((screen.getByLabelText(/Review capacity/i) as HTMLInputElement).value).toBe("12");
    expect(screen.getByText(/Workspace default: 3\.2 h\/week/i)).toBeInTheDocument();
  });

  it("offers the rung this analysis ran at even when it is not a standard one", () => {
    panel(inputsUsed({ scopePct: 0.85, scopeDeclared: true }));
    expect(scope().value).toBe("0.85");
    expect(screen.getByRole("option", { name: /At least 85%/i })).toBeInTheDocument();
  });
});
