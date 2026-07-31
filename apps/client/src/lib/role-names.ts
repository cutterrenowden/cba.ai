/**
 * One display name per role across the app (audit BL-43): the finance
 * role previously rendered as "finance analyst", "Finance Analyst" (CSS
 * capitalize), and "Finance analyst" depending on the surface.
 */
const ROLE_DISPLAY_NAME: Record<string, string> = {
  admin: "Admin",
  manager: "Manager",
  reviewer: "Reviewer",
  finance_analyst: "Finance analyst",
};

export function roleDisplayName(role: string): string {
  const known = ROLE_DISPLAY_NAME[role];
  if (known) return known;
  const spaced = role.replaceAll("_", " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
