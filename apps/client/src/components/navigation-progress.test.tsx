// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/dashboard";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

import { NavigationProgress } from "./navigation-progress";

/** Dispatches a real click on an anchor, the way the document listener sees it. */
function clickAnchor(attrs: Record<string, string>, init: MouseEventInit = {}) {
  const anchor = document.createElement("a");
  for (const [name, value] of Object.entries(attrs)) {
    anchor.setAttribute(name, value);
  }
  anchor.textContent = "go";
  document.body.appendChild(anchor);
  act(() => {
    anchor.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }),
    );
  });
  return anchor;
}

const bar = () => screen.getByTestId("navigation-progress");

/**
 * Stops jsdom from attempting a real document navigation (which it cannot do
 * and warns about). Registered after the component's own listener, so that
 * listener still observes an unprevented event.
 */
let unswallow: (() => void) | null = null;

function renderBar() {
  const result = render(<NavigationProgress />);
  const stop = (event: Event) => event.preventDefault();
  document.addEventListener("click", stop);
  unswallow = () => document.removeEventListener("click", stop);
  return result;
}

/** Advances past the anti-flicker delay. */
function settle() {
  act(() => {
    vi.advanceTimersByTime(200);
  });
}

describe("NavigationProgress", () => {
  beforeEach(() => {
    pathname = "/dashboard";
    window.history.replaceState({}, "", "/dashboard");
    vi.useFakeTimers();
  });

  afterEach(() => {
    unswallow?.();
    unswallow = null;
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("is idle before any navigation", () => {
    renderBar();
    expect(bar()).toHaveAttribute("data-pending", "false");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("shows progress after an in-app link click", () => {
    renderBar();
    clickAnchor({ href: "/settings" });
    settle();
    expect(bar()).toHaveAttribute("data-pending", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading page");
  });

  it("stays hidden for navigations that resolve before the delay", () => {
    renderBar();
    clickAnchor({ href: "/settings" });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(bar()).toHaveAttribute("data-pending", "false");
  });

  it("clears once the destination pathname renders", () => {
    const { rerender } = renderBar();
    clickAnchor({ href: "/settings" });
    settle();
    expect(bar()).toHaveAttribute("data-pending", "true");

    pathname = "/settings";
    act(() => {
      rerender(<NavigationProgress />);
    });
    expect(bar()).toHaveAttribute("data-pending", "false");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it.each([
    ["external origin", { href: "https://example.com/x" }, {}],
    ["new tab", { href: "/settings", target: "_blank" }, {}],
    ["download", { href: "/settings", download: "" }, {}],
    ["same path", { href: "/dashboard" }, {}],
    ["pure hash", { href: "#section" }, {}],
    ["modifier-click", { href: "/settings" }, { metaKey: true }],
  ])("ignores %s", (_name, attrs, init) => {
    renderBar();
    clickAnchor(attrs, init);
    settle();
    expect(bar()).toHaveAttribute("data-pending", "false");
  });

  it("is hidden from assistive technology as a decorative bar", () => {
    renderBar();
    expect(bar()).toHaveAttribute("aria-hidden", "true");
  });
});
