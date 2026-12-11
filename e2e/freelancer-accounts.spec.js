import { test, expect, adminLogin, gotoFreelancerAccounts, openTab, searchAccount, rowFor, emailOf, API_URL } from "./helpers.js";

test.describe("Master Admin → Freelancer Accounts", () => {
  test("Test 01 – Freelancer Accounts page, tabs, columns, filters, counts", async ({ page, diagnostics }) => {
    await adminLogin(page);
    await gotoFreelancerAccounts(page);

    for (const name of [/^All/, /Pending Approval/, /Approved \/ Active/, /Rejected/, /Suspended/]) {
      await expect(page.getByRole("tab", { name })).toBeVisible();
    }
    for (const col of ["Account", "Profile", "Email Verified", "Approval", "Status", "Registered", "Action"]) {
      await expect(page.getByRole("columnheader", { name: new RegExp(col) }).first()).toBeVisible();
    }
    await expect(page.getByPlaceholder(/search freelancer/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /next/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /prev/i })).toBeVisible();
    await expect(page.getByLabel("Filter by service category")).toBeVisible();
    await expect(page.getByText(/Showing \d+ of \d+ accounts/)).toBeVisible();

    // Summary counts on tabs must match what the server reports for each filter.
    const token = await page.evaluate(() =>
      Object.values(localStorage).find((v) => typeof v === "string" && v.split(".").length === 3)
    );
    expect(token, "master admin token present in browser storage").toBeTruthy();
    for (const [label, key] of [["Pending Approval", "PENDING_APPROVAL"], ["Approved / Active", "APPROVED"], ["Rejected", "REJECTED"]]) {
      const tab = page.getByRole("tab", { name: new RegExp(label) });
      const shown = Number((await tab.textContent()).match(/\((\d+)\)/)?.[1]);
      const r = await page.request.get(
        `${API_URL}/api/master-admin/accounts?role=freelancer&approval=${key}&limit=1`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      expect(r.ok()).toBeTruthy();
      const body = await r.json();
      expect(shown).toBe(body.pagination?.total ?? body.total);
    }

    await openTab(page, /Pending Approval/);
    await expect(rowFor(page, emailOf("pending-1"))).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/test01-accounts.png", fullPage: true });

    // 401 on /api/auth/me is the normal anonymous portal-session probe; ERR_ABORTED is a navigation-cancelled fetch.
    expect(
      diagnostics.failedRequests.filter((f) => !f.includes("/api/auth/me") && !f.includes("ERR_ABORTED")),
      "failed requests"
    ).toEqual([]);
  });

  test("Test 02 – Pending freelancer verification", async ({ page, request }) => {
    await adminLogin(page);
    await gotoFreelancerAccounts(page);
    await openTab(page, /Pending Approval/);
    await searchAccount(page, "pending-1@");
    const row = rowFor(page, emailOf("pending-1"));
    await expect(row).toBeVisible();
    await expect(row).toContainText("Demo Pending One");
    await expect(row).toContainText("Pending Approval");
    await expect(row.locator("td").nth(1)).toContainText(/[A-Za-z]{3,}/); // profession/service
    await expect(row).toContainText(/\d{4}/); // registration date
    await expect(row).toContainText("100%");
    await page.screenshot({ path: "e2e/screenshots/test02-pending-row.png" });

    const pendingTab = page.getByRole("tab", { name: /Pending Approval/ });
    const count = Number((await pendingTab.textContent()).match(/\((\d+)\)/)[1]);
    await page.getByPlaceholder(/search freelancer/i).fill("");
    await expect(page.getByText(/Showing \d+ of \d+ accounts/)).toBeVisible();
    expect(count).toBeGreaterThanOrEqual(3);

    await page.reload();
    await openTab(page, /Pending Approval/);
    await expect(rowFor(page, emailOf("pending-1")).first()).toContainText("Pending Approval");

    // Not public: pending profile / listings
    const { fixtures } = await import("./helpers.js");
    const pid = fixtures()["pending-1"].publicId;
    expect((await request.get(`${API_URL}/api/marketplace/freelancers/${pid}`)).status()).toBe(404);
  });
});
