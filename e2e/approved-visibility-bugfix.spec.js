import { test, expect, adminLogin, fixtures, API_URL } from "./helpers.js";

const REAL_ID = "6b1bc2c6c33badc16f4b1fa7";
const PUBLIC_ID = "shraddha-mehra-4b1fa7";

test.describe("Approved freelancer visibility – video-editing", () => {
  test("Exact approved freelancer is on /services/video-editing once, with no private data", async ({ page, request }) => {
    await adminLogin(page);
    await page.goto(`/master-admin/freelancers/${REAL_ID}`);
    await expect(page.getByRole("heading", { name: "Shraddha mehra" })).toBeVisible();
    await expect(page.getByText(/approved/i).first()).toBeVisible();

    const pub = await page.context().newPage();
    await pub.goto("/services/video-editing?search=Shraddha");
    await expect(pub.getByText("Shraddha mehra", { exact: true })).toHaveCount(1);
    await pub.screenshot({ path: "e2e/screenshots/bugfix-video-editing-listing.png", fullPage: true });
    await pub.reload();
    await expect(pub.getByText("Shraddha mehra", { exact: true })).toHaveCount(1);

    await pub.getByRole("link", { name: /view profile/i }).first().click();
    await pub.waitForURL(new RegExp(`/freelancers/${PUBLIC_ID}`));
    await expect(pub.getByText("Shraddha mehra").first()).toBeVisible();
    expect(await pub.content()).not.toContain("7898474876");
    await pub.screenshot({ path: "e2e/screenshots/bugfix-public-profile.png", fullPage: true });

    const r = await request.get(`${API_URL}/api/marketplace/categories/video-editing/freelancers?limit=50`);
    const text = await r.text();
    expect(text.split(PUBLIC_ID).length - 1).toBe(1);
    expect(text).not.toContain("7898474876");
    expect(text).not.toMatch(/"(email|mobile)"/i);
    for (const key of ["pending-2", "pending-3", "rejected-1"]) {
      expect(text).not.toContain(fixtures()[key].publicId);
    }
  });
});
