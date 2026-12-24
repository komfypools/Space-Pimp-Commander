import { expect, test } from "@playwright/test";

/**
 * Targeted check: the one-touch campaign must parse, initialize, and start stage 1.
 * Does not run the full multi-stage 15s×N campaign (that belongs on device).
 */
test("combined-frontier campaign button starts stage 1 without page errors", async ({ page }) => {
  test.setTimeout(60_000);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/combined-frontier.html");
  await expect(page.locator("#status")).toContainText(/Renderer ready/, { timeout: 30_000 });
  await expect(page.locator("#campaign")).toBeEnabled();

  await page.locator("#campaign").click();

  // First stage should begin measuring within a few seconds of world build.
  await expect(page.locator("#status")).toContainText(/Campaign 1\//, { timeout: 45_000 });
  await expect(page.locator("#campaign")).toBeDisabled();

  expect(pageErrors, `uncaught page errors: ${pageErrors.join(" | ")}`).toEqual([]);
});
