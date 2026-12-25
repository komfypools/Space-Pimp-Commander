import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

test("GLB intake, inspection, voxel conversion and semantic export work", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  await expect(page.locator("#sourceStats")).toContainText("triangles");
  const initial = JSON.parse(await page.locator("#report").textContent() || "{}");
  expect(initial.source.meshes).toBeGreaterThan(0);
  expect(initial.source.triangles).toBeGreaterThan(0);
  expect(initial.source.license).toBe("CC0-1.0");
  expect(initial.source.file).toBe("town_barrel.glb");

  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
  const report = JSON.parse(await page.locator("#report").textContent() || "{}");
  expect(report.conversion.algorithm).toContain("@margoengine/voxel-edit");
  expect(report.conversion.grid_size).toHaveLength(3);
  expect(report.conversion.output_voxels).toBeGreaterThan(0);
  expect(report.conversion.elapsed_ms).toBeGreaterThanOrEqual(0);
  expect(report.conversion.material_slots).toBeGreaterThan(0);
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/margo-barrel-voxel.png", fullPage: true });

  await page.locator("#role").selectOption("prop");
  await page.locator("#assetId").fill("spc.asset.test-rock");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#export").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("spc.asset.test-rock.json");
  expect(errors).toEqual([]);
});

test("architectural GLB can be loaded and voxelized", async ({ page }) => {
  await page.goto("technology-lab.html");
  await page.locator("#model").selectOption("town_saloon");
  await page.locator("#load").click();
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  const source = JSON.parse(await page.locator("#report").textContent() || "{}").source;
  expect(source.triangles).toBeGreaterThan(100);
  expect(source.file).toBe("town_saloon.glb");
  await page.locator("#pitch").evaluate((el: HTMLInputElement) => { el.value = "0.2"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
  const report = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
  expect(report.output_voxels).toBeGreaterThan(100);
  expect(report.color_sources.texture_vertices, "saloon GLB should contribute sampled texture colours").toBeGreaterThan(0);
  expect(report.texture_sampled_vertices).toBeGreaterThan(0);
  expect(report.palette_color_count).toBeGreaterThan(1);
  expect(report.palette_preview.some((entry: { color: string }) => entry.color.toLowerCase() !== "#ffffff"),
    "voxel palette must retain non-white source appearance").toBe(true);
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/margo-saloon-voxel.png", fullPage: true });
});

test("Margo voxelizer can process the complete 46-model repository library", async ({ page }, testInfo) => {
  test.setTimeout(900000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  const assets = await page.locator("#model option").evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  expect(assets).toHaveLength(46);
  const results: Array<{ asset: string; voxels: number; elapsed_ms: number; grid_size: number[]; color_sources: Record<string, number> }> = [];
  for (const asset of assets) {
    await page.locator("#model").selectOption(asset);
    await page.locator("#load").click();
    await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
    const source = JSON.parse(await page.locator("#report").textContent() || "{}").source;
    const maxDimension = Math.max(...source.bounds.size);
    const pitch = Math.max(0.04, Math.min(0.32, maxDimension / 24));
    await page.locator("#pitch").evaluate((el: HTMLInputElement, value) => {
      el.value = String(value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, pitch);
    await page.locator("#algorithm").selectOption("margo");
    await page.locator("#sampling").selectOption("surface");
    await page.locator("#convert").click();
    await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
    const conversion = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
    expect(conversion.output_voxels, asset + " must produce occupied voxels").toBeGreaterThan(0);
    expect(conversion.grid_size).toHaveLength(3);
    results.push({ asset, voxels: conversion.output_voxels, elapsed_ms: conversion.elapsed_ms, grid_size: conversion.grid_size, color_sources: conversion.color_sources });
  }
  expect(results).toHaveLength(46);
  expect(errors).toEqual([]);
  console.log("MARGO_46_ASSET_REPORT", JSON.stringify(results));
  await mkdir("artifacts", { recursive: true });
  await writeFile("artifacts/margo-46-asset-report.json", JSON.stringify(results, null, 2) + "\n");
  await testInfo.attach("margo-46-asset-report.json", { body: Buffer.from(JSON.stringify(results, null, 2)), contentType: "application/json" });
});

test("same GLB can be compared against the retained SPC baseline", async ({ page }) => {
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  await page.locator("#algorithm").selectOption("baseline");
  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Baseline converted", { timeout: 30000 });
  const baseline = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
  expect(baseline.output_voxels).toBeGreaterThan(0);
  await page.locator("#algorithm").selectOption("margo");
  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
  const margo = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
  expect(margo.output_voxels).toBeGreaterThan(0);
  expect(margo.algorithm).toContain("@margoengine/voxel-edit");
});

test("Margo solid mode voxelizes a real repository asset and reports closure diagnostics", async ({ page }) => {
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  await page.locator("#sampling").selectOption("solid");
  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
  const conversion = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
  expect(conversion.output_voxels).toBeGreaterThan(0);
  expect(conversion.open_rows).not.toBeUndefined();
});


test("viewport resolution and appearance controls update the live previews", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  const canvas = page.locator("#sourceView canvas");
  const cssWidth = await canvas.evaluate(el => el.getBoundingClientRect().width);
  await page.locator("#resolution").evaluate((el: HTMLInputElement) => { el.value = "2"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  const renderWidth = await canvas.evaluate(el => (el as HTMLCanvasElement).width);
  expect(renderWidth).toBeGreaterThan(cssWidth * 1.5);
  await page.locator("#exposure").evaluate((el: HTMLInputElement) => { el.value = "1.5"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("#background").selectOption("#d5dde2");
  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Margo converted", { timeout: 60000 });
  await page.locator("#voxelWireframe").check();
  expect(errors).toEqual([]);
});
