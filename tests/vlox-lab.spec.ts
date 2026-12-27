import { test, expect } from "@playwright/test";

test("Vlox Lab boots the official worker-backed Babylon world", async ({ page }) => {
  test.setTimeout(180000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", error => {
    pageErrors.push(error.stack || error.message);
    console.log("PAGEERROR", error.stack || error.message);
  });
  page.on("console", message => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
      console.log("BROWSER_ERROR", message.text());
    }
  });
  page.on("requestfailed", request => console.log("REQUEST_FAILED", request.url(), request.failure()?.errorText));

  await page.goto("vlox-lab.html");
  await page.waitForFunction(() => {
    const state = document.querySelector("#vloxState")?.textContent || "";
    return state.includes("Official Vlox baseline rendered") || state.includes("Vlox baseline failed");
  }, { timeout: 150000 });
  const reportText = await page.locator("#vloxReport").textContent();
  console.log("VLOX_LAB_REPORT", reportText);
  const report = JSON.parse(reportText || "{}");
  expect(await page.locator("#vloxState").textContent()).toContain("Official Vlox baseline rendered");
  expect(report.result).toBe("ready");
  expect(report.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(report.world_state?.generator_count).toBeGreaterThan(0);
  expect(report.rendered_mesh_count).toBeGreaterThan(0);
  expect(report.rendered_vertex_count).toBeGreaterThan(0);
  expect(report.worker_errors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
