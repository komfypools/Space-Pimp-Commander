import { test, expect } from "@playwright/test";

test("Vlox initializes its worker-backed Babylon world", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/vlox-lab.html");
  await expect(page.locator("h1")).toContainText("Vlox runtime benchmark");
  await page.getByRole("button", { name: "START VLOX WORLD" }).click();
  await expect(page.locator("#status")).toContainText("Vlox world started", { timeout: 90000 });
  await expect(page.locator("#engine")).toHaveText("Vlox");
  await expect(page.locator("#startup")).not.toHaveText("—");
  expect(pageErrors).toEqual([]);
});
