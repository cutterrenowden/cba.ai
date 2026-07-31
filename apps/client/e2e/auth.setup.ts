import { expect, test as setup } from "@playwright/test";

const E2E_EMAIL = "e2e-manager@acme.test";
const E2E_PASSWORD = "e2e-password-123!";

/**
 * Logs in through the real login page once and saves the session cookie
 * for every test project. Cookies are host-scoped (ports ignored), so the
 * same state works against both e2e servers.
 */
setup("authenticate", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(E2E_EMAIL);
  await page.getByLabel(/password/i).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await page.waitForURL(/dashboard/);
  await expect(page.locator("body")).not.toContainText("Invalid");
  await page.context().storageState({ path: "e2e/.auth/user.json" });
});
