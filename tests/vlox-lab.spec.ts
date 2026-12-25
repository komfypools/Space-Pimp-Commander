import { expect, test } from "@playwright/test";

test("Vlox production workers initialize the official Babylon world", async ({ page, context }) => {
  test.setTimeout(180000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedWorkerRequests: string[] = [];

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  context.on("requestfailed", request => {
    if (/Contexts\/(World|Generator|Mesher)/.test(request.url())) {
      failedWorkerRequests.push(`${request.url()}: ${request.failure()?.errorText}`);
    }
  });

  await page.goto("vlox-lab.html");
  await expect(page.locator("h1")).toContainText("Vlox runtime compatibility test");
  await expect(page.locator("#restartVlox")).toBeVisible();
  await expect(page.locator("#vloxState")).toContainText("Official Vlox baseline rendered", {
    timeout: 150000,
  });

  const result = await page.evaluate(() => (window as any).__VLOX_TEST__);
  expect(result?.ready).toBe(true);
  expect(result?.report?.result).toBe("ready");
  expect(result?.report?.startup_profile).toBe("official");
  expect(result?.report?.world_state?.voxel_registered).toBe(true);
  expect(result?.report?.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_mesh_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_vertex_count).toBeGreaterThan(0);
  expect(result?.report?.worker_errors).toEqual([]);
  expect(failedWorkerRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors.filter(message => !/favicon/i.test(message))).toEqual([]);
});
