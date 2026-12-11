import { test, expect, adminLogin, gotoFreelancerAccounts, openTab, searchAccount, rowFor, emailOf, fixtures, API_URL, DOMAIN } from "./helpers.js";

test.describe.configure({ mode: "serial" });

const listingUrl = (slug, name) => `/services/${slug}?search=${encodeURIComponent(name)}`;
const card = (page, name) => page.getByText(`[DEMO] ${name}`, { exact: true });

test.describe("Public landing / marketplace visibility", () => {
  test("Test 05 – Approved freelancer visible once per relevant category; private data hidden", async ({ page, request }) => {
    const fx = fixtures()["pending-1"]; // approved by Test 04
    expect(fx.categories.length).toBeGreaterThanOrEqual(2);

    for (const cat of fx.categories) {
      await page.goto(listingUrl(cat.slug, "Demo Pending One"));
      await expect(card(page, "Demo Pending One")).toHaveCount(1); // visible, no duplicates
      await page.reload();
      await expect(card(page, "Demo Pending One")).toHaveCount(1);
    }
    await page.screenshot({ path: "e2e/screenshots/test05-category-listing.png", fullPage: true });

    await page.getByRole("link", { name: /view profile/i }).first().click();
    await page.waitForURL(new RegExp(`/freelancers/${fx.publicId}`));
    await expect(page.getByText("Demo Pending One").first()).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain(DOMAIN);
    expect(html).not.toMatch(/\+91 90000/);
    await page.screenshot({ path: "e2e/screenshots/test05-public-profile.png", fullPage: true });

    const api = await request.get(`${API_URL}/api/marketplace/freelancers/${fx.publicId}`);
    expect(api.status()).toBe(200);
    const body = await api.text();
    expect(body).not.toContain(DOMAIN);
    expect(body).not.toMatch(/"(email|mobile)"/i);

    for (const cat of fx.categories) {
      const list = await request.get(`${API_URL}/api/marketplace/categories/${cat.slug}/freelancers?search=Demo%20Pending%20One`);
      const text = await list.text();
      expect(text.split(fx.publicId).length - 1, `${cat.slug} duplicates`).toBe(1);
      expect(text).not.toContain(DOMAIN);
    }
  });

  test("Test 05 (cont.) – Pending, rejected-resubmitted freelancers are not visible", async ({ page, request }) => {
    for (const key of ["pending-2", "pending-3", "rejected-1"]) {
      const fx = fixtures()[key];
      expect((await request.get(`${API_URL}/api/marketplace/freelancers/${fx.publicId}`)).status(), key).toBe(404);
      for (const cat of fx.categories) {
        const r = await request.get(`${API_URL}/api/marketplace/categories/${cat.slug}/freelancers?limit=50&search=${encodeURIComponent(fx.name)}`);
        expect(await r.text(), `${key}/${cat.slug}`).not.toContain(fx.publicId);
      }
    }
    const p2 = fixtures()["pending-2"];
    await page.goto(listingUrl(p2.categories[0].slug, "Demo Pending Two"));
    await expect(page.getByText("Demo Pending Two")).toHaveCount(0);
    await page.goto(`/freelancers/${p2.publicId}`);
    await expect(page.getByText("Demo Pending Two")).toHaveCount(0);
  });

  test("Regression – Suspend hides freelancer immediately; reactivate restores", async ({ page, request }) => {
    const fx = fixtures()["pending-1"];
    await adminLogin(page);
    await gotoFreelancerAccounts(page);
    await openTab(page, /Approved \/ Active/);
    await searchAccount(page, "pending-1@");

    page.once("dialog", (d) => d.accept("[E2E TEST] suspension check"));
    const suspended = page.waitForResponse((r) => r.url().includes(`/accounts/${fx.id}/status`));
    await rowFor(page, emailOf("pending-1")).getByRole("button", { name: "Suspend" }).click();
    expect((await suspended).status()).toBe(200);
    await expect(rowFor(page, emailOf("pending-1")).getByRole("button", { name: "Reactivate" })).toBeVisible();

    expect((await request.get(`${API_URL}/api/marketplace/freelancers/${fx.publicId}`)).status()).toBe(404);
    const pub = await page.context().newPage();
    await pub.goto(listingUrl(fx.categories[0].slug, "Demo Pending One"));
    await expect(pub.getByText("[DEMO] Demo Pending One", { exact: true })).toHaveCount(0);
    await pub.close();

    page.once("dialog", (d) => d.accept());
    const reactivated = page.waitForResponse((r) => r.url().includes(`/accounts/${fx.id}/status`));
    await rowFor(page, emailOf("pending-1")).getByRole("button", { name: "Reactivate" }).click();
    expect((await reactivated).status()).toBe(200);

    expect((await request.get(`${API_URL}/api/marketplace/freelancers/${fx.publicId}`)).status()).toBe(200);
    const pub2 = await page.context().newPage();
    await pub2.goto(listingUrl(fx.categories[0].slug, "Demo Pending One"));
    await expect(pub2.getByText("[DEMO] Demo Pending One", { exact: true })).toHaveCount(1);
    await pub2.close();
  });

  test("Regression – Client Accounts page and detail modal unchanged", async ({ page }) => {
    await adminLogin(page);
    await page.goto("/master-admin/dashboard?section=Client+accounts");
    await expect(page.getByPlaceholder(/search client/i)).toBeVisible();
    await expect(page.getByRole("tablist", { name: /freelancer approval filter/i })).toHaveCount(0);
    const first = page.getByRole("button", { name: "View", exact: true }).first();
    await first.click();
    await expect(page.getByRole("button", { name: /close account modal/i })).toBeAttached();
    await expect(page).toHaveURL(/section=Client/);
    await page.screenshot({ path: "e2e/screenshots/regression-client-modal.png" });
  });

  test("Regression – Category navigation and custom quote modal still open", async ({ page }) => {
    const fx = fixtures()["approved-1"];
    await page.goto("/");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await page.goto(`/services/${fx.categories[0].slug}`);
    await expect(page.getByRole("button", { name: /get custom quote/i }).first()).toBeVisible();
    await page.getByRole("button", { name: /get custom quote/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: /close service enquiry form/i })).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/regression-quote-modal.png" });
  });
});

