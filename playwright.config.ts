import { defineConfig, devices } from "@playwright/test";

/**
 * Defaults to the dev server. Point PLAYWRIGHT_BASE_URL at a production preview
 * (`npm run build` then `PORT=3100 npm start`) to run the same suite against the built client
 * bundle: dev-only behaviour has hidden a completely broken client-side navigation before.
 */
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const MANAGES_DEV_SERVER = !process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "desktop-safari", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"], channel: "chrome" } },
    { name: "mobile-safari", use: { ...devices["iPhone 13"] } },
  ],
  webServer: MANAGES_DEV_SERVER
    ? { command: "npm run dev", url: BASE_URL, reuseExistingServer: true, timeout: 120_000 }
    : undefined,
});
