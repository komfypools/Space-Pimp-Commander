import { expect, test } from "@playwright/test";

test("official minimal dve_box Vlox example registers and renders voxel geometry", async ({ page }, testInfo) => {
  test.setTimeout(150000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const consoleMessages: Array<{ type: string; text: string }> = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    consoleMessages.push({ type: message.type(), text: message.text() });
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await page.goto("vlox-lab.html");
  await expect(page.locator("#restartVlox")).toBeVisible();
  await expect(page.locator("#copyVloxReport")).toBeVisible();
  await expect(page.locator("#vloxState")).toContainText(
    /Official Vlox baseline rendered|Vlox baseline failed/,
    { timeout: 120000 },
  );
  const result = await page.evaluate(() => (window as any).__VLOX_TEST__);
  console.log("VLOX_MINIMAL_TEST_DIAGNOSTICS", JSON.stringify({
    report: result?.report,
    console: consoleMessages,
    pageErrors,
    consoleErrors,
  }));
  await testInfo.attach("vlox-minimal-report.json", {
    body: Buffer.from(JSON.stringify({
      report: result?.report,
      console: consoleMessages,
      pageErrors,
      consoleErrors,
    }, null, 2)),
    contentType: "application/json",
  });
  await page.screenshot({
    path: "artifacts/vlox-minimal-dve-box.png",
    fullPage: true,
  });

  expect(result?.ready).toBe(true);
  expect(result?.report?.qualification).toBe("official-vlox-minimal-dve_box");
  expect(result?.report?.world_state?.voxel_registered).toBe(true);
  expect(result?.report?.world_state?.voxel_id).not.toBeNull();
  expect(result?.report?.world_state?.active_sector_count).toBeGreaterThan(0);
  expect(result?.report?.result).toBe("ready");
  expect(result?.report?.stages.map((stage: any) => stage.name)).toContain(
    "world-start-task-dispatched",
  );
  // The Babylon skybox is not world geometry. Require actual Vlox meshes.
  expect(result?.report?.scene_mesh_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_mesh_count).toBeGreaterThan(0);
  expect(result?.report?.rendered_vertex_count).toBeGreaterThan(0);
  expect(result?.report?.mesh_bounds?.length).toBeGreaterThan(0);
  expect(result?.report?.mesh_bounds?.every((mesh: any) =>
    mesh.name?.toLowerCase() !== "skybox" &&
    mesh.material?.toLowerCase() !== "skybox"
  )).toBe(true);

  const canvasBounds = await page.locator("#vloxCanvas").boundingBox();
  expect(canvasBounds?.width).toBeGreaterThan(200);
  expect(canvasBounds?.height).toBeGreaterThan(200);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors.filter(message => !/favicon/i.test(message))).toEqual([]);
});
