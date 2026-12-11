import { test, expect, adminLogin, gotoFreelancerAccounts, openTab, searchAccount, rowFor, emailOf, fixtures, API_URL } from "./helpers.js";

test.describe.configure({ mode: "serial" });

test.describe("Master Admin → Freelancer detail page & approval", () => {
  test("Test 03 – Full freelancer detail page (not a modal)", async ({ page }) => {
    const fx = fixtures()["pending-1"];
    await adminLogin(page);
    await gotoFreelancerAccounts(page);
    await openTab(page, /Pending Approval/);
    await searchAccount(page, "pending-1@");
    await rowFor(page, emailOf("pending-1")).getByRole("button", { name: "View Profile" }).click();

    await page.waitForURL(new RegExp(`/master-admin/freelancers/${fx.id}$`));
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Demo Pending One");

    for (const title of [
      /1\. Personal Information/,
      /2\. Professional Information/,
      /3\. Services and Categories/,
      /4\. Skills and Tools/,
      /5\. Portfolio Images and Videos/,
      /6\. Social Media Links/,
      /7\. Availability/,
      /8\. Registration Information/,
      /9\. Approval Status and History/,
    ]) {
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(page.getByText("Raipur").first()).toBeVisible();
    await expect(page.getByText(/Chhattisgarh/).first()).toBeVisible();
    await expect(page.getByText(/3-5 Years/).first()).toBeVisible();
    await expect(page.getByText(/Pending Approval/i).first()).toBeVisible();
    for (const k of fx.categories) await expect(page.getByText(k.name).first()).toBeVisible();

    // Portfolio: images render (not broken) and a video entry is present
    const imgs = page.locator("section img, main img");
    expect(await imgs.count()).toBeGreaterThan(0);
    await expect(page.getByText(/video/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /pricing & packages|verification & payment/i })).toHaveCount(0);

    await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reject" })).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/test03-detail-page.png", fullPage: true });

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Demo Pending One");

    await page.goBack();
    await expect(page).toHaveURL(/\/master-admin\/dashboard/);
  });

  test("Test 04 – Approve freelancer, status persists, duplicate handled", async ({ page, request }) => {
    const fx = fixtures()["pending-1"];
    await adminLogin(page);
    await page.goto(`/master-admin/freelancers/${fx.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Demo Pending One");
    await page.getByRole("button", { name: "Approve" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const done = page.waitForResponse(
      (r) => r.url().includes(`/accounts/${fx.id}/approval`) && r.request().method() === "POST"
    );
    await dialog.getByRole("button", { name: "Confirm" }).click();
    expect((await done).status()).toBe(200);
    await expect(page.getByText(/approved/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
    await page.screenshot({ path: "e2e/screenshots/test04-approved-detail.png", fullPage: true });

    await gotoFreelancerAccounts(page);
    await openTab(page, /Pending Approval/);
    await searchAccount(page, "pending-1@");
    await expect(rowFor(page, emailOf("pending-1"))).toHaveCount(0);
    await openTab(page, /Approved \/ Active/);
    await searchAccount(page, "pending-1@");
    await expect(rowFor(page, emailOf("pending-1"))).toContainText("Approved");

    await page.reload();
    await openTab(page, /Approved \/ Active/);
    await searchAccount(page, "pending-1@");
    await expect(rowFor(page, emailOf("pending-1"))).toContainText("Approved");

    // Duplicate approval (safe: server answers 409 and changes nothing)
    const token = await page.evaluate(() =>
      Object.values(localStorage).find((v) => typeof v === "string" && v.split(".").length === 3)
    );
    const dup = await request.post(`${API_URL}/api/master-admin/accounts/${fx.id}/approval`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { action: "APPROVE" },
    });
    expect(dup.status()).toBe(409);
  });

  test("Reject requires a reason in the confirmation modal", async ({ page }) => {
    const fx = fixtures()["pending-3"];
    await adminLogin(page);
    await page.goto(`/master-admin/freelancers/${fx.id}`);
    await page.getByRole("button", { name: "Reject" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Confirm" }).click();
    await expect(dialog).toBeVisible(); // blocked without a reason
    await dialog.getByRole("button", { name: /cancel/i }).click();
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("Access control", () => {
  test("Unauthenticated users cannot open Master Admin pages or APIs", async ({ page, request }) => {
    const fx = fixtures()["pending-2"];
    await page.goto(`/master-admin/freelancers/${fx.id}`);
    await expect(page).toHaveURL(/\/master-admin$/);
    await expect(page.locator("#password")).toBeVisible();
    for (const [method, url] of [
      ["get", `/api/master-admin/accounts?role=freelancer`],
      ["get", `/api/master-admin/accounts/${fx.id}`],
      ["post", `/api/master-admin/accounts/${fx.id}/approval`],
    ]) {
      const r = await request[method](`${API_URL}${url}`, {
        headers: { "X-Requested-With": "XMLHttpRequest" },
        data: method === "post" ? { action: "APPROVE" } : undefined,
      });
      expect(r.status(), url).toBe(401);
    }
  });
});
