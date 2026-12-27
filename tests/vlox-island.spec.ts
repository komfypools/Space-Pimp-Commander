import { test, expect } from "@playwright/test";

test("procedural island generates varied voxel terrain and objects", async ({ page }) => {
  test.setTimeout(180000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const generatorProbes: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.stack || error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
    if (message.text().includes("SPC_ISLAND_GENERATOR_PROBE")) generatorProbes.push(message.text());
  });

  await page.goto("voxel-island.html");
  await page.waitForFunction(() => {
    const state = document.querySelector("#vloxState")?.textContent || "";
    return state.includes("Procedural voxel island rendered") || state.includes("Vlox baseline failed");
  }, { timeout: 150000 });

  const reportText = await page.locator("#vloxReport").textContent();
  const workerDiagnostics = await Promise.all(page.workers().map(async worker => {
    try { return await worker.evaluate(() => ({ name: (globalThis as any).name, ready: (globalThis as any).__spcGeneratorReady || null, generateCalls: (globalThis as any).__spcGenerateCalls || 0 })); }
    catch (error) { return { error: String(error) }; }
  }));
  console.log("WORKER_DIAGNOSTICS", JSON.stringify(workerDiagnostics));
  console.log("PROCEDURAL_ISLAND_REPORT", reportText);
  console.log("GENERATOR_PROBES", JSON.stringify(generatorProbes));
  console.log("PAGE_ERRORS", JSON.stringify(pageErrors));
  console.log("CONSOLE_ERRORS", JSON.stringify(consoleErrors));
  const report = JSON.parse(reportText || "{}");
  expect(await page.locator("#vloxState").textContent()).toContain("Procedural voxel island rendered");
  expect(generatorProbes.length).toBeGreaterThan(0);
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
