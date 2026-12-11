import { expect, test, type Page } from "@playwright/test";

/** Collect uncaught errors, console errors and failed BFF calls while a page is open. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.url().includes("/api/bff/") && r.status() >= 500) problems.push(`${r.status()} ${r.url()}`);
  });
  return problems;
}

test("every sidebar section loads without errors", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link").first()).toBeVisible({ timeout: 60_000 });
  const hrefs = await nav.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(10);

  for (const href of hrefs) {
    await test.step(href, async () => {
      const problems = watch(page);
      await page.goto(href);
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(/something went wrong|page not found/i)).toHaveCount(0);
      expect(problems, href).toEqual([]);
      page.removeAllListeners("pageerror");
      page.removeAllListeners("console");
      page.removeAllListeners("response");
    });
  }
});

test("the active sidebar item follows the page", async ({ page }) => {
  await page.goto("/admin/providers/sources");
  const nav = page.getByRole("navigation", { name: "Main" });
  const active = nav.locator("a.shadow-sm");
  await expect(active).toHaveCount(1);
  await expect(active).toHaveAttribute("href", "/admin/providers/sources");
});

test("sign out ends the session", async ({ browser }) => {
  // Own context: signing out revokes the refresh token, which the other tests share.
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
  await page.locator("#password").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 90_000 });
  await page.getByRole("button", { name: "Open account menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await ctx.close();
});
