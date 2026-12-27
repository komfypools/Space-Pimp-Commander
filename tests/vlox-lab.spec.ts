import { test, expect } from "@playwright/test";

test("Vlox Lab initializes its worker-backed Babylon world", async ({ page }) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", error => {
    pageErrors.push(error.stack || error.message);
    console.log("PAGEERROR", error.stack || error.message);
  });
  page.on("console", message => {
    console.log("BROWSER", message.type(), message.text());
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", request => console.log("REQUEST_FAILED", request.url(), request.failure()?.errorText));
  await page.goto("vlox-lab.html");
  await expect(page.locator("h1")).toContainText("Vlox runtime benchmark");
  await page.getByRole("button", { name: "START VLOX WORLD" }).click();
  await expect(page.locator("#status")).toContainText("Vlox world started", { timeout: 120000 });
  await expect(page.locator("#engine")).toHaveText("Vlox");
  await expect(page.locator("#startup")).not.toHaveText("—");
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
