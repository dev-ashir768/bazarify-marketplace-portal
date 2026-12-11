import { expect, test } from "@playwright/test";

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("admin pages redirect to login", async ({ page }) => {
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/login/);
  });

  test("wrong password shows an error and no session", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
    await page.locator("#password").fill("definitely-wrong-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    const names = (await page.context().cookies()).map((c) => c.name);
    expect(names).not.toContain("bz_at");
  });

  test("forgot password never reveals whether the email exists", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("nobody-e2e@example.com");
    await page.getByRole("button").filter({ hasText: /send|reset/i }).first().click();
    await expect(page.getByText(/if an account exists|check your (email|inbox)/i).first()).toBeVisible();
  });
});

test("tokens stay in httpOnly cookies", async ({ page }) => {
  await page.goto("/admin");
  const cookies = await page.context().cookies();
  for (const name of ["bz_at", "bz_rt"]) {
    expect(cookies.find((c) => c.name === name)?.httpOnly).toBe(true);
  }
  expect(await page.evaluate(() => document.cookie)).not.toMatch(/bz_(at|rt)/);
});
