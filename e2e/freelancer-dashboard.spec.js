import { test, expect, portalLogin, adminLogin, gotoFreelancerAccounts, openTab, searchAccount, rowFor, emailOf, fixtures, API_URL } from "./helpers.js";

test.describe.configure({ mode: "serial" });

const PENDING_MSG =
  "Your profile has been submitted successfully and is awaiting Master Admin approval.";

async function logout(page) {
  await page.context().clearCookies();
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

test.describe("Freelancer dashboard approval banner", () => {
  test("Test 06 – Pending banner, then approved account has no pending banner", async ({ page }) => {
    await portalLogin(page, "pending-2");
    await expect(page.getByText(PENDING_MSG)).toBeVisible();
    await expect(page.getByRole("link", { name: /edit profile/i }).first()).toBeVisible(); // dashboard stays usable
    await page.screenshot({ path: "e2e/screenshots/test06-pending-banner.png", fullPage: true });

    await logout(page);
    await portalLogin(page, "approved-1");
    await expect(page.getByText(/your profile is approved/i)).toBeVisible();
    await expect(page.getByText(PENDING_MSG)).toHaveCount(0);
    await page.screenshot({ path: "e2e/screenshots/test06-approved-banner.png", fullPage: true });
  });

  test("Test 07 – Rejected freelancer edits profile and resubmits", async ({ page, request }) => {
    const fx = fixtures()["rejected-1"];
    await portalLogin(page, "rejected-1");
    await expect(page.getByText(/your profile was not approved/i)).toBeVisible();
    await expect(page.getByText(/Portfolio samples are incomplete/)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/test07-rejected-banner.png", fullPage: true });

    await page.getByRole("link", { name: "Edit Profile" }).first().click();
    await page.waitForURL(/\/freelancer\/profile/);
    const bio = page.locator("#fp-bio");
    await expect(bio).toBeVisible();
    await bio.fill("[E2E TEST] Updated synthetic bio with sample work links added for resubmission.");
    const saved = page.waitForResponse(
      (r) => r.url().includes("/profile/freelancer") && ["PUT", "PATCH", "POST"].includes(r.request().method())
    );
    await page.getByRole("button", { name: /save profile/i }).click();
    expect((await saved).ok()).toBeTruthy();

    await page.goto("/freelancer/dashboard");
    const resub = page.waitForResponse((r) => r.url().includes("/api/freelancer/resubmit-approval"));
    await page.getByRole("button", { name: "Resubmit for Approval" }).click();
    expect((await resub).status()).toBe(200);
    await expect(page.getByText(PENDING_MSG)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/test07-resubmitted.png", fullPage: true });

    // Master Admin sees them in Pending again
    await logout(page);
    await adminLogin(page);
    await gotoFreelancerAccounts(page);
    await openTab(page, /Pending Approval/);
    await searchAccount(page, "rejected-1@");
    await expect(rowFor(page, emailOf("rejected-1"))).toContainText("Pending Approval");

    // Still hidden publicly
    expect((await request.get(`${API_URL}/api/marketplace/freelancers/${fx.publicId}`)).status()).toBe(404);
  });
});

