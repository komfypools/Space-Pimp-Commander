import { expect, test } from "@playwright/test";

test("PlayCanvas initializes and renders the shared benchmark scene", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("playcanvas-lab.html");
  await expect(page.locator("#status")).toContainText(/PlayCanvas running|PlayCanvas startup failed/, { timeout: 90000 });
  const result = await page.evaluate(() => (window as any).__PLAYCANVAS_BENCHMARK__);
  expect(result?.ready).toBe(true);
  expect(result.report.engine).toBe("PlayCanvas");
  expect(result.report.object_count).toBe(441);
  expect(["WebGPU", "WebGL2"]).toContain(result.report.backend);
  await expect(page.locator("#objects")).toHaveText("441");
  await expect(page.locator("#fps")).not.toHaveText("—", { timeout: 15000 });
  expect(pageErrors).toEqual([]);
});
