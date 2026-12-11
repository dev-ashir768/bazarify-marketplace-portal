import { expect, test, type Page } from "@playwright/test";

// These open the first row of each list; they need data (`make seed-demo` in marketplace-apis).

async function openFirstRow(page: Page, list: string, detail: RegExp) {
  await page.goto(list);
  const row = page.locator("tbody tr.cursor-pointer").first();
  await row.waitFor({ timeout: 15_000 }).catch(() => {});
  test.skip((await row.count()) === 0, "no rows: run make seed-demo");
  await row.click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("orders list opens an order detail", async ({ page }) => {
  await openFirstRow(page, "/admin/orders", /\/admin\/orders\/[\w-]+$/);
  await expect(page.getByText(/customer/i).first()).toBeVisible();
});

test("products list opens a product detail", async ({ page }) => {
  await openFirstRow(page, "/admin/catalog/products", /\/admin\/catalog\/products\/[\w-]+$/);
});

test("order filters live in the URL", async ({ page }) => {
  await page.goto("/admin/orders?page=2");
  await page.reload();
  await expect(page).toHaveURL(/page=2/);
});
