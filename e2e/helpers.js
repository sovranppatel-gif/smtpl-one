import fs from "node:fs";
import path from "node:path";
import { test as base, expect } from "@playwright/test";

export const E2E_DIR = import.meta.dirname;
export const FRONTEND_URL = process.env.E2E_FRONTEND_URL || "http://localhost:5500";
export const API_URL = process.env.E2E_API_URL || "http://localhost:4500";
export const DOMAIN = "approval-demo.scholers.invalid";
export const DEMO_PASSWORD = "DemoUser@123";
export const FIXTURE_FILE = path.join(E2E_DIR, ".fixtures.json");

export const fixtures = () => JSON.parse(fs.readFileSync(FIXTURE_FILE, "utf8"));
export const emailOf = (key) => `${key}@${DOMAIN}`;

// Master Admin credentials come from the developer's existing server/.env and are never logged.
export function masterAdminCreds() {
  const file = path.resolve(E2E_DIR, "../../server/.env");
  const out = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^(MASTER_ADMIN_EMAIL|MASTER_ADMIN_PASSWORD)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  if (!out.MASTER_ADMIN_EMAIL || !out.MASTER_ADMIN_PASSWORD) {
    throw new Error("MASTER_ADMIN_EMAIL / MASTER_ADMIN_PASSWORD missing in server/.env");
  }
  return { email: out.MASTER_ADMIN_EMAIL, password: out.MASTER_ADMIN_PASSWORD };
}

export async function adminLogin(page) {
  const { email, password } = masterAdminCreds();
  await page.goto("/master-admin");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /login as master admin/i }).click();
  await page.waitForURL(/\/master-admin\/dashboard/);
}

export async function gotoFreelancerAccounts(page) {
  await page.goto("/master-admin/dashboard?section=Freelancer+accounts");
  await expect(page.getByRole("tablist", { name: /freelancer approval filter/i })).toBeVisible();
}

export async function openTab(page, name) {
  const res = page.waitForResponse(
    (r) => r.url().includes("/api/master-admin/accounts") && r.request().method() === "GET"
  );
  await page.getByRole("tab", { name }).click();
  await res;
}

export async function searchAccount(page, text) {
  const input = page.getByPlaceholder(/search freelancer/i);
  if ((await input.inputValue()) === text) return; // filter already applied; tab change refetched
  const res = page.waitForResponse(
    (r) => r.url().includes("/api/master-admin/accounts") && r.url().includes("q=")
  );
  await input.fill(text);
  await res;
}

export const rowFor = (page, email) => page.locator("tr", { hasText: email });

export async function portalLogin(page, key) {
  await page.goto("/freelancer/login");
  await page.locator("#portal-login-email").fill(emailOf(key));
  await page.locator("#portal-login-password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/freelancer\/dashboard/);
}

// Collects console errors and failed requests per test and attaches them to the report.
export const test = base.extend({
  diagnostics: [
    async ({ page }, use, testInfo) => {
      const consoleErrors = [];
      const failedRequests = [];
      page.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(m.text());
      });
      page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));
      page.on("requestfailed", (r) =>
        failedRequests.push(`${r.method()} ${r.url()} :: ${r.failure()?.errorText}`)
      );
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith(API_URL)) {
          failedRequests.push(`${r.request().method()} ${r.url()} -> ${r.status()}`);
        }
      });
      const bag = { consoleErrors, failedRequests };
      await use(bag);
      if (consoleErrors.length || failedRequests.length) {
        await testInfo.attach("diagnostics", {
          body: JSON.stringify(bag, null, 2),
          contentType: "application/json",
        });
      }
    },
    { auto: true },
  ],
});

export { expect };
