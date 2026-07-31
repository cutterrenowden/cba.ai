// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BackToBacklogButton, backToBacklogHref } from "./BackToBacklogButton";

describe("backToBacklogHref", () => {
  it("returns to the input step and preserves the goal as a query param", () => {
    expect(backToBacklogHref("Deliver the portal rebuild")).toBe(
      "/planning/analyses/new?goal=Deliver%20the%20portal%20rebuild",
    );
  });

  it("URL-encodes special characters in the goal", () => {
    expect(backToBacklogHref("Ship A&B / v2?")).toBe(
      "/planning/analyses/new?goal=Ship%20A%26B%20%2F%20v2%3F",
    );
  });

  it("omits the query when the goal is empty or whitespace", () => {
    expect(backToBacklogHref("")).toBe("/planning/analyses/new");
    expect(backToBacklogHref("   ")).toBe("/planning/analyses/new");
  });
});

describe("BackToBacklogButton", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders a link to the backlog/input step carrying the goal", () => {
    render(<BackToBacklogButton goal="Deliver the portal rebuild" />);
    const link = screen.getByRole("link", { name: /back to backlog/i });
    expect(link).toHaveAttribute(
      "href",
      "/planning/analyses/new?goal=Deliver%20the%20portal%20rebuild",
    );
  });
});
