/**
 * Guards the Settings hub's destination table.
 *
 * The reported bug ("Team takes me to Company context") came from Team being
 * silently dropped for non-admins, leaving Company context as the first card
 * in the same grid. These tests pin both halves of the fix: Team always
 * resolves to its own route, and it stays visible - marked restricted -
 * for roles that cannot manage it.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ALL_HUB_LINKS,
  CLASSIC_LINKS,
  HUB_SECTIONS,
  PEOPLE_LINKS,
  resolveHubLinks,
  resolveHubSections,
  type Permission,
} from "./hub-links";

const APP_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

/** Mirrors the RBAC answers for the seeded admin and manager roles. */
const adminAllows = () => true;
const managerAllows = (permission: Permission) =>
  ["manageTasks", "manageProjects", "managePrograms", "logOutcomes"].includes(
    permission,
  );

function hrefFor(label: string): string | undefined {
  return ALL_HUB_LINKS.find((link) => link.label === label)?.href;
}

describe("hub destinations", () => {
  it("sends Team and Company context to different, correct routes", () => {
    expect(hrefFor("Team")).toBe("/settings/team");
    expect(hrefFor("Company context")).toBe("/planning/context");
  });

  it("has no duplicate destinations", () => {
    const hrefs = ALL_HUB_LINKS.map((link) => link.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("points every link at a route that exists on disk", () => {
    const missing = ALL_HUB_LINKS.filter((link) => {
      const segments = link.href.split("/").filter(Boolean);
      const dir = path.join(APP_DIR, ...segments);
      return !existsSync(path.join(dir, "page.tsx"));
    }).map((link) => `${link.label} -> ${link.href}`);

    expect(missing).toEqual([]);
  });

  it("keeps Team in a different section from Company context", () => {
    const sectionOf = (label: string) =>
      HUB_SECTIONS.find((section) =>
        section.links.some((link) => link.label === label),
      )?.title;

    expect(sectionOf("Team")).toBe("People");
    expect(sectionOf("Company context")).toBe("Workspace");
  });
});

describe("resolveHubLinks", () => {
  it("keeps Team visible for a role that cannot manage it, marked restricted", () => {
    const resolved = resolveHubLinks(PEOPLE_LINKS, managerAllows);
    const team = resolved.find((link) => link.href === "/settings/team");

    expect(team).toBeDefined();
    expect(team?.allowed).toBe(false);
  });

  it("marks Team allowed for an administrator", () => {
    const resolved = resolveHubLinks(PEOPLE_LINKS, adminAllows);
    expect(resolved.find((link) => link.href === "/settings/team")?.allowed).toBe(
      true,
    );
  });

  it("hides internal tooling the role cannot use", () => {
    const governance = HUB_SECTIONS.find(
      (section) => section.title === "Governance",
    );
    const hrefs = resolveHubLinks(governance!.links, managerAllows).map(
      (link) => link.href,
    );

    expect(hrefs).not.toContain("/admin");
    expect(hrefs).not.toContain("/admin/policies");
    expect(hrefs).not.toContain("/audit-log");
    expect(hrefs).toContain("/planning/reviews");
  });

  it("only shows classic tools whose actions the role may perform", () => {
    const hrefs = resolveHubLinks(CLASSIC_LINKS, managerAllows).map(
      (link) => link.href,
    );

    expect(hrefs).toContain("/tasks/new");
    expect(hrefs).not.toContain("/assumptions");
    expect(hrefs).not.toContain("/reports");
  });

  it("leaves ungated links untouched", () => {
    const resolved = resolveHubLinks(PEOPLE_LINKS, () => false);
    expect(resolved.find((link) => link.href === "/account")?.allowed).toBe(true);
  });
});

describe("resolveHubSections", () => {
  it("drops a section once every link in it is hidden", () => {
    const sections = [
      { title: "Kept", links: [{ href: "/a", label: "A", description: "" }] },
      {
        title: "Dropped",
        links: [
          {
            href: "/b",
            label: "B",
            description: "",
            requires: "adminSettings" as Permission,
          },
        ],
      },
    ];

    expect(resolveHubSections(sections, () => false).map((s) => s.title)).toEqual([
      "Kept",
    ]);
  });

  it("keeps People and Workspace for a non-admin", () => {
    const titles = resolveHubSections(HUB_SECTIONS, managerAllows).map(
      (section) => section.title,
    );
    expect(titles).toContain("People");
    expect(titles).toContain("Workspace");
  });

  it("shows every section to an administrator", () => {
    const resolved = resolveHubSections(HUB_SECTIONS, adminAllows);
    expect(resolved.map((section) => section.title)).toEqual([
      "People",
      "Workspace",
      "Governance",
    ]);
    expect(resolved.every((section) => section.links.every((l) => l.allowed))).toBe(
      true,
    );
  });
});
