import { expect, test } from "@playwright/test";

test("frontier art benchmark renders its scene, switches biomes, and completes a measured run", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("frontier-art-benchmark.html");
  await expect(page.getByRole("heading", { name: "Frontier Art Benchmark" })).toBeVisible();
  const canvas = page.locator("#view");
  await expect(canvas).toBeVisible();
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext("webgl2");
    return !!gl && el.width > 0 && el.height > 0;
  })).toBe(true);

  await page.getByRole("button", { name: "Fungal basin" }).click();
  await expect(page.locator("#status")).toContainText("fungal biome");
  await page.locator("#density").evaluate((el: HTMLInputElement) => { el.value = "1.5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#detail").evaluate((el: HTMLInputElement) => { el.value = "3"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.getByRole("button", { name: "Regenerate" }).click();
  await expect(page.locator("#status")).toContainText("generated");

  await page.getByRole("button", { name: "Run 30-second test" }).click();
  await expect(page.locator("#status")).toContainText("Benchmark complete", { timeout: 45_000 });
  await expect(page.locator("#resultHint")).toContainText("Completed");
  expect(errors, "uncaught browser errors").toEqual([]);
});
