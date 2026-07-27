import type { can } from "@cba/api";

/**
 * Destination table for the Settings hub, kept separate from the page so the
 * routing and permission rules can be asserted directly in tests.
 *
 * The primary nav stays workflow-only (Dashboard / Analyses / Reviews /
 * Reports); every other destination in the product is reachable from here.
 */

export type Permission = Parameters<typeof can>[1];

/**
 * What to do when the signed-in role lacks a link's `requires` permission.
 *
 * `"hide"` (the default) is right for internal tooling that would only be
 * noise for other roles - admin pages, the audit log, the classic intake
 * forms. `"badge"` keeps the card visible but marks it as restricted, which
 * is right for destinations every member is expected to know exist: silently
 * removing Team left non-admins clicking the neighbouring card and guessing
 * URLs instead of learning that an administrator owns access.
 */
export type DeniedBehavior = "hide" | "badge";

export type HubLink = {
  href: string;
  label: string;
  description: string;
  /** Permission the destination itself enforces server-side. */
  requires?: Permission;
  whenDenied?: DeniedBehavior;
};

export type HubSection = {
  title: string;
  links: HubLink[];
};

export type ResolvedHubLink = HubLink & {
  /** False when the role may open the page but cannot act on it. */
  allowed: boolean;
};

export type ResolvedHubSection = {
  title: string;
  links: ResolvedHubLink[];
};

/**
 * People and access. Deliberately separate from "Workspace" below: Team is
 * about who can sign in, Company context is about the planning inputs. They
 * were adjacent cards in one grid before, which made them easy to confuse.
 */
export const PEOPLE_LINKS: HubLink[] = [
  {
    href: "/settings/team",
    label: "Team",
    description:
      "People with access to this workspace. Invite teammates, set their role, and manage pending invitations.",
    requires: "adminSettings",
    whenDenied: "badge",
  },
  {
    href: "/account",
    label: "Your account",
    description: "Your own name, email, and password.",
  },
];

/** Planning inputs and connections - data, not people. */
export const WORKSPACE_LINKS: HubLink[] = [
  {
    href: "/planning/context",
    label: "Company context",
    description:
      "Goals, rates, skills, and policies that ground every analysis.",
  },
  {
    href: "/planning/capacity",
    label: "Capacity",
    description:
      "Utilization, mentor and review bottlenecks, and supported intern range.",
  },
  {
    href: "/planning/integrations",
    label: "Jira integration",
    description:
      "Optional: connect Jira to sync your backlog. Pasting a backlog works without it.",
    requires: "manageIntegrations",
  },
  {
    href: "/planning/usage",
    label: "AI usage & limits",
    description:
      "Month-to-date AI spend against your plan's included amount and cap.",
    requires: "adminSettings",
  },
];

export const GOVERNANCE_LINKS: HubLink[] = [
  {
    href: "/planning/reviews",
    label: "Review queue",
    description: "Staffing-affecting plans awaiting human sign-off.",
  },
  {
    href: "/audit-log",
    label: "Audit log",
    description: "Append-only record of every consequential action.",
    requires: "viewAudit",
  },
  {
    href: "/admin/policies",
    label: "Policies",
    description: "Review thresholds, offset caps, and retention settings.",
    requires: "adminSettings",
  },
  {
    href: "/admin/prompts",
    label: "Prompt versions",
    description: "Versioned prompts used by the AI normalizers.",
    requires: "adminSettings",
  },
  {
    href: "/admin",
    label: "Admin home",
    description: "Administrative overview and legacy integration connections.",
    requires: "adminSettings",
  },
];

export const CLASSIC_LINKS: HubLink[] = [
  {
    href: "/tasks/new",
    label: "Task intake (classic)",
    description: "Single-task cost-benefit intake from the original workflow.",
    requires: "manageTasks",
  },
  {
    href: "/projects/new",
    label: "Project intake (classic)",
    description: "Project + subtasks intake from the original workflow.",
    requires: "manageProjects",
  },
  {
    href: "/programs/new",
    label: "Program intake (classic)",
    description: "Internship program economics from the original workflow.",
    requires: "managePrograms",
  },
  {
    href: "/assumptions",
    label: "Assumptions",
    description: "Versioned rate assumptions used by the classic analyses.",
    requires: "manageAssumptions",
  },
  {
    href: "/outcomes/new",
    label: "Outcomes",
    description: "Log actual cost/time/quality against past recommendations.",
    requires: "logOutcomes",
  },
  {
    href: "/reviews",
    label: "Reviews (classic)",
    description: "Review queue for classic task-intake recommendations.",
    requires: "reviewRecommendations",
  },
  {
    href: "/reports",
    label: "Reports (classic)",
    description: "Exports produced by the classic workflow.",
    requires: "exportReports",
  },
];

export const HUB_SECTIONS: HubSection[] = [
  { title: "People", links: PEOPLE_LINKS },
  { title: "Workspace", links: WORKSPACE_LINKS },
  { title: "Governance", links: GOVERNANCE_LINKS },
];

/**
 * Drops links the role may not use unless they opt into a restricted badge.
 * Takes a plain predicate rather than a session user so the rules can be
 * exercised without constructing one.
 */
export function resolveHubLinks(
  links: HubLink[],
  allows: (permission: Permission) => boolean,
): ResolvedHubLink[] {
  return links.flatMap((link): ResolvedHubLink[] => {
    const allowed = !link.requires || allows(link.requires);
    if (allowed) return [{ ...link, allowed: true }];
    if (link.whenDenied === "badge") return [{ ...link, allowed: false }];
    return [];
  });
}

export function resolveHubSections(
  sections: HubSection[],
  allows: (permission: Permission) => boolean,
): ResolvedHubSection[] {
  return sections
    .map((section) => ({
      title: section.title,
      links: resolveHubLinks(section.links, allows),
    }))
    .filter((section) => section.links.length > 0);
}

/** Every destination the hub can render, for route-existence assertions. */
export const ALL_HUB_LINKS: HubLink[] = [
  ...PEOPLE_LINKS,
  ...WORKSPACE_LINKS,
  ...GOVERNANCE_LINKS,
  ...CLASSIC_LINKS,
];
