import { expect, test as setup } from "@playwright/test";

setup("sign in as admin", async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) throw new Error("Set E2E_EMAIL/E2E_PASSWORD or LOCAL_ADMIN_* in .env.local");
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 90_000 });
  await page.context().storageState({ path: "e2e/.auth/admin.json" });
});
