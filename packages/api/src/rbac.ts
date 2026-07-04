import type { Role } from "@cba/db";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyId: string;
};

const permissions = {
  manageTasks: ["manager", "admin"] as Role[],
  manageProjects: ["manager", "admin"] as Role[],
  managePrograms: ["manager", "admin"] as Role[],
  manageAssumptions: ["finance_analyst", "admin"] as Role[],
  runAnalysis: ["manager", "finance_analyst", "admin"] as Role[],
  viewRecommendations: [
    "manager",
    "finance_analyst",
    "reviewer",
    "admin",
  ] as Role[],
  reviewRecommendations: ["reviewer", "admin"] as Role[],
  viewAudit: ["reviewer", "admin"] as Role[],
  exportReports: ["manager", "reviewer", "admin", "finance_analyst"] as Role[],
  logOutcomes: ["manager", "finance_analyst", "admin"] as Role[],
  adminSettings: ["admin"] as Role[],
  manageIntegrations: ["admin"] as Role[],
};

export function can(user: SessionUser, action: keyof typeof permissions): boolean {
  return permissions[action].includes(user.role);
}

export function assertCan(
  user: SessionUser,
  action: keyof typeof permissions,
): void {
  if (!can(user, action)) {
    throw new Error(`Forbidden: ${action} requires elevated role`);
  }
}
