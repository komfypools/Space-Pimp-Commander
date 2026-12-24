import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

type BenchmarkReport = {
  build_id: string;
  measurement_complete: boolean;
  pass: string | null;
  voxel_cells: number;
  chunk_count: number;
  removed_voxels: number;
  edit_ms: number | null;
  remesh_ms: number | null;
  fps_avg: number | null;
  fps_min: number | null;
  frame_time_p50_ms: number | null;
  frame_time_p95_ms: number | null;
  duration_ms: number | null;
  run_history: unknown[];
  features: {
    lastFiveCraterEdits?: {
      removedVoxels: number;
      chunkRemeshOperations: number;
      verified: boolean;
    };
  };
  errors: string[];
};

test("automated combined-frontier benchmark completes, destroys terrain, and emits a valid report", async ({ page }) => {
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/combined-frontier.html");
  await expect(page.locator("#status")).toContainText(/Renderer ready/, { timeout: 30_000 });

  // Use HIGH for predictable CI execution. Device-specific MAX performance is
  // measured on the user's actual device, not inferred from the hosted runner.
  await page.locator("#high").click();
  await expect(page.locator("#damage")).toBeEnabled({ timeout: 30_000 });
  await page.locator("#repeat").click();

  await expect.poll(async () => {
    const raw = await page.locator("#report").textContent();
    if (!raw) return false;
    try { return (JSON.parse(raw) as BenchmarkReport).measurement_complete; }
    catch { return false; }
  }, { timeout: 45_000, intervals: [500, 1000, 1500] }).toBe(true);

  const raw = await page.locator("#report").textContent();
  if (!raw) throw new Error("Benchmark report element was empty.");
  const report = JSON.parse(raw) as BenchmarkReport;

  const artifactDir = resolve(process.cwd(), "test-results");
  mkdirSync(artifactDir, { recursive: true });
  writeFileSync(resolve(artifactDir, "combined-frontier-benchmark.json"), JSON.stringify({
    captured_at: new Date().toISOString(),
    runner: "GitHub Actions Chromium",
    device_specific_mobile_performance: false,
    report,
    page_errors: pageErrors,
  }, null, 2));

  expect(report.measurement_complete).toBe(true);
  expect(report.duration_ms).toBeGreaterThanOrEqual(14_000);
  expect(report.voxel_cells).toBeGreaterThan(0);
  expect(report.chunk_count).toBeGreaterThan(0);
  expect(report.features.lastFiveCraterEdits?.verified).toBe(true);
  expect(report.features.lastFiveCraterEdits?.removedVoxels).toBeGreaterThan(0);
  expect(report.fps_avg).toBeGreaterThan(0);
  expect(report.fps_min).toBeGreaterThan(0);
  expect(report.frame_time_p50_ms).toBeGreaterThan(0);
  expect(report.frame_time_p95_ms).toBeGreaterThan(0);
  expect(report.errors).toEqual([]);
  expect(pageErrors, "uncaught browser errors during benchmark").toEqual([]);
});
