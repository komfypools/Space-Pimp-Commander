import { expect, test } from "@playwright/test";

test("frontier art benchmark renders its scene, switches biomes, and completes a measured run", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("frontier-art-benchmark.html?duration=3000");
  await expect(page.getByRole("heading", { name: "Frontier Art Benchmark" })).toBeVisible();
  const canvas = page.locator("#view");
  await expect(canvas).toBeVisible();
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext("webgl2");
    return !!gl && el.width > 0 && el.height > 0;
  }), { timeout: 20_000 }).toBe(true);
  if (errors.length) throw new Error("Page errors after initial render: " + errors.join(" | "));
  await page.screenshot({ path: "test-results/frontier-art-benchmark-initial.png" });

  await page.locator("[data-biome=\"fungal\"]").click();
  await page.waitForTimeout(500);
  if (errors.length) throw new Error("Page errors after biome switch: " + errors.join(" | "));
  await expect(page.locator("#status")).toContainText("fungal biome");
  await page.locator("#density").evaluate((el: HTMLInputElement) => { el.value = "0.75"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#detail").evaluate((el: HTMLInputElement) => { el.value = "1"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(page.locator("#status")).toContainText("generated");

  await page.getByRole("button", { name: "Run 30-second test" }).click();
  await expect(page.locator("#status")).toContainText("Benchmark complete", { timeout: 20_000 });
  await expect(page.locator("#resultHint")).toContainText("Completed");
  expect(errors, "uncaught browser errors").toEqual([]);
});
