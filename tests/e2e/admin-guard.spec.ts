import { expect, test } from "@playwright/test";

test.describe("Admin Route & API Guards (TIP-008 / TIP-009)", () => {
  test("redirects unauthenticated /admin and /admin/yeu-cau to /admin/login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);

    await page.goto("/admin/yeu-cau");
    await expect(page).toHaveURL(/\/admin\/login$/);

    await expect(page.getByRole("heading", { name: /Đăng nhập BTC/ })).toBeVisible();
  });

  test("rejects unauthenticated direct calls to protected admin API routes", async ({ request }) => {
    const res = await request.get("/api/admin/requests");
    expect([401, 403, 503]).toContain(res.status());

    const postRes = await request.post("/api/admin/tracks", {
      data: { title: "Unauthorized", artist: "Guest" },
    });
    expect([401, 403, 503]).toContain(postRes.status());
  });
});
