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
  const workerDiagnostics = await Promise.all(page.workers().map(async worker => {
    try { return await worker.evaluate(() => ({ name: (globalThis as any).name, ready: (globalThis as any).__spcGeneratorReady || null, generateCalls: (globalThis as any).__spcGenerateCalls || 0, generateCompleted: (globalThis as any).__spcGenerateCompleted || 0, paintCalls: (globalThis as any).__spcPaintCalls || 0, lastGenerateMs: (globalThis as any).__spcLastGenerateMs || 0, sectorBounds: (globalThis as any).__spcSectorBounds || null })); }
    catch (error) { return { error: String(error) }; }
  }));
  console.log("WORKER_DIAGNOSTICS", JSON.stringify(workerDiagnostics));
  console.log("PROCEDURAL_ISLAND_REPORT", reportText);
  await page.screenshot({ path: "test-results/vlox-island/island.png" });
  console.log("PAGE_ERRORS", JSON.stringify(pageErrors));
  console.log("CONSOLE_ERRORS", JSON.stringify(consoleErrors));
  const report = JSON.parse(reportText || "{}");
  expect(await page.locator("#vloxState").textContent()).toContain("Procedural voxel island rendered");
  const generatorWorker = workerDiagnostics.find((worker: any) => worker.ready?.started && worker.generateCalls > 0);
  expect(generatorWorker).toBeTruthy();
  expect(generatorWorker.generateCompleted).toBeGreaterThan(0);
  expect(generatorWorker.paintCalls).toBeGreaterThan(1000);
  expect(generatorWorker.sectorBounds?.sector).toMatchObject({ x: 16, y: 256, z: 16 });
  expect(generatorWorker.sectorBounds?.section).toMatchObject({ x: 16, y: 16, z: 16 });
  expect(report.qualification).toBe("procedural-voxel-island");
  expect(report.result).toBe("ready");
  expect(report.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(report.rendered_mesh_count).toBeGreaterThan(10);
  expect(report.rendered_vertex_count).toBeGreaterThan(10000);
  expect(report.world_state?.gen_all_done_sector_count).toBeGreaterThan(20);
  expect(report.world_state?.task_status?.generating).toEqual([0, 0]);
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
