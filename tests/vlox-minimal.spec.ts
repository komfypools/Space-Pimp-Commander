import { expect, test } from "@playwright/test";

test("production Vlox Minimal page renders real voxel geometry", async ({ page }, testInfo) => {
  test.setTimeout(180000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !/favicon/i.test(message.text())) {
      consoleErrors.push(message.text());
    }
  });

  await page.goto("vlox-minimal.html");
  await expect(page.locator("#view canvas")).toBeVisible();
  await expect(page.locator("#status")).toContainText(
    "Vlox world rendered",
    { timeout: 160000 },
  );

  const result = await page.evaluate(() => (window as any).__VLOX_MINIMAL__);
  expect(result?.ready).toBe(true);
  expect(result?.report?.result).toBe("ready");
  expect(result?.report?.world_state?.voxel_registered).toBe(true);
  expect(result?.report?.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(result?.report?.world_state?.generator_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_mesh_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_vertex_count).toBeGreaterThan(0);
  expect(result?.report?.worker_errors).toEqual([]);
  expect(result?.report?.stages.map((stage: any) => stage.name)).toContain("voxel-geometry-rendered");

  const canvas = await page.locator("#view canvas").boundingBox();
  expect(canvas?.width).toBeGreaterThan(300);
  expect(canvas?.height).toBeGreaterThan(250);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);

  await testInfo.attach("vlox-minimal-rendered.png", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
  await testInfo.attach("vlox-minimal-report.json", {
    body: Buffer.from(JSON.stringify({ report: result.report, pageErrors, consoleErrors }, null, 2)),
    contentType: "application/json",
  });
  console.log("VLOX_MINIMAL_RENDER_PROOF", JSON.stringify(result.report));
});
