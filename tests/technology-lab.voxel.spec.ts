import { expect, test } from "@playwright/test";

test("GLB intake, inspection, voxel conversion and semantic export work", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("technology-lab.html");
  await expect(page.locator("#sourceState")).toContainText("Loaded", { timeout: 30000 });
  expect(await page.locator("#model option").count()).toBe(46);
  await expect(page.locator("#sourceStats")).toContainText("triangles");
  const initial = JSON.parse(await page.locator("#report").textContent() || "{}");
  expect(initial.source.meshes).toBeGreaterThan(0);
  expect(initial.source.triangles).toBeGreaterThan(0);
  expect(initial.source.license).toBe("CC0-1.0");
  expect(initial.source.file).toBe("town_barrel.glb");

  await page.locator("#convert").click();
  await expect(page.locator("#voxelState")).toContainText("Converted");
  const report = JSON.parse(await page.locator("#report").textContent() || "{}");
  expect(report.conversion.output_voxels).toBeGreaterThan(0);
  expect(report.conversion.elapsed_ms).toBeGreaterThanOrEqual(0);
  expect(report.conversion.material_slots).toBeGreaterThan(0);
  expect(report.conversion.candidate_cell_tests).toBeGreaterThan(0);
  expect(report.conversion.algorithm).toContain("triangle-AABB");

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
  const report = JSON.parse(await page.locator("#report").textContent() || "{}").conversion;
  expect(report.output_voxels).toBeGreaterThan(100);
});
