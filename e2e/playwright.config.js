import { defineConfig } from "@playwright/test";

// Requires: frontend on :5500 (npm run dev), backend on :4500 (npm --prefix server start), dev DB.
export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.js/,
  globalSetup: "./global-setup.js",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: "./results",
  reporter: [["list"], ["html", { outputFolder: "./report", open: "never" }]],
  use: {
    baseURL: process.env.E2E_FRONTEND_URL || "http://localhost:5500",
    channel: "chrome",
    headless: true,
    screenshot: "on",
    trace: "retain-on-failure",
  },
});
