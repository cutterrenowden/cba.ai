/**
 * Synthetic Jira workspace registry.
 *
 * Set discipline:
 * - dev: inspected freely; improvement cycles iterate against these.
 * - regression: run with every change; behavior is pinned by expectations.
 * - holdout: run only after a change is finalized on dev; never tuned
 *   against. Failures here are reported in results, not iterated on.
 */
import { buildWorkspace, type AuthoredWorkspace, type BuiltWorkspace } from "./authoring";
import { paymentsPlatform } from "./workspaces/payments-platform";
import { dataMigration } from "./workspaces/data-migration";
import { mobileRelease } from "./workspaces/mobile-release";
import { platformSre } from "./workspaces/platform-sre";
import { securityCompliance } from "./workspaces/security-compliance";
import { greenfieldPrototype } from "./workspaces/greenfield-prototype";
import { ecommerceReplatform } from "./workspaces/ecommerce-replatform";
import { mlExperimentation } from "./workspaces/ml-experimentation";

export * from "./authoring";
export { WORKSPACE_EXPECTATIONS } from "./expectations";

export const AUTHORED_WORKSPACES: AuthoredWorkspace[] = [
  paymentsPlatform,
  dataMigration,
  mobileRelease,
  platformSre,
  securityCompliance,
  greenfieldPrototype,
  ecommerceReplatform,
  mlExperimentation,
];

export function allWorkspaces(): BuiltWorkspace[] {
  return AUTHORED_WORKSPACES.map(buildWorkspace);
}

export function workspacesForSet(set: AuthoredWorkspace["set"]): BuiltWorkspace[] {
  return allWorkspaces().filter((workspace) => workspace.set === set);
}

export function workspaceById(id: string): BuiltWorkspace {
  const found = allWorkspaces().find((workspace) => workspace.id === id);
  if (!found) throw new Error(`Unknown synthetic workspace: ${id}`);
  return found;
}
