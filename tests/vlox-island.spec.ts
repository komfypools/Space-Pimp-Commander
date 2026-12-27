import { test, expect } from "@playwright/test";

test("procedural island generates varied voxel terrain and objects", async ({ page }) => {
  test.setTimeout(180000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.stack || error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await page.goto("voxel-island.html");
  await page.waitForFunction(() => {
    const state = document.querySelector("#vloxState")?.textContent || "";
    return state.includes("Procedural voxel island rendered") || state.includes("Vlox baseline failed");
  }, { timeout: 150000 });

  const reportText = await page.locator("#vloxReport").textContent();
  console.log("PROCEDURAL_ISLAND_REPORT", reportText);
  const report = JSON.parse(reportText || "{}");
  expect(await page.locator("#vloxState").textContent()).toContain("Procedural voxel island rendered");
  expect(report.qualification).toBe("procedural-voxel-island");
  expect(report.result).toBe("ready");
  expect(report.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(report.rendered_mesh_count).toBeGreaterThan(0);
  expect(report.rendered_vertex_count).toBeGreaterThan(0);
  expect(report.voxel_palette).toEqual([
    "spc_grass", "spc_dirt", "spc_stone", "spc_sand",
    "spc_wood", "spc_leaf", "spc_crystal", "spc_mushroom"
  ]);
  const verticalBounds = (report.mesh_bounds || []).flatMap((mesh: { min: number[]; max: number[] }) => [mesh.min[1], mesh.max[1]]);
  expect(Math.max(...verticalBounds) - Math.min(...verticalBounds)).toBeGreaterThan(5);
  expect(report.worker_errors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
