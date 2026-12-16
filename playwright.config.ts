import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against a real local stack (Postgres/Redis/OpenSearch via `make infra`).
 * Set E2E_EMAIL / E2E_PASSWORD for the admin login.
 */

const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/, use: { channel: process.env.CI ? undefined : "chrome" } },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome", storageState: "e2e/.auth/admin.json" },
      dependencies: ["setup"],
    },
  ],
  webServer: [
    {
      command: "uv run uvicorn app.main:app --port 8003",
      cwd: "../marketplace-apis",
      url: "http://localhost:8003/health",
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      // Production build: dev mode compiles each page on first visit, which is too slow for e2e.
      command: `pnpm build && pnpm start --port ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      reuseExistingServer: true,
      timeout: 300_000,
    },
  ],
});
