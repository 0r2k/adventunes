import { expect, test } from "@playwright/test";

test("home loads hymn catalog shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AdvenTunes" })).toBeVisible();
  await expect(page.getByPlaceholder("Buscar por número o nombre")).toBeVisible();
});
