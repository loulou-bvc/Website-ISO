import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const E2E_DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/noctis_e2e";

export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  retries: 0,
  use: { baseURL, channel: "chrome" },
  projects: [
    { name: "mobile", use: { ...devices["iPhone 14"], defaultBrowserType: "chromium", channel: "chrome" } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 }, channel: "chrome" } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "node scripts/e2e-db.ts && npm run build && npm run start",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 300_000,
        env: { DATABASE_URL: E2E_DATABASE_URL, ADMIN_PASSWORD: "demo-admin" },
      },
});
