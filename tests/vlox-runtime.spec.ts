import { expect, test } from "@playwright/test";

const profiles = [
  { id: "terrain-heightmap", expectedStage: "world-start-task-dispatched" },
  { id: "official", expectedStage: "world-start-task-dispatched" },
  { id: "small-render-radius", expectedStage: "world-start-task-dispatched" },
  { id: "small-generation-radius", expectedStage: "world-start-task-dispatched" },
  { id: "small-max-radius", expectedStage: "world-start-task-dispatched" },
  { id: "medium-render-radius", expectedStage: "world-start-task-dispatched" },
  { id: "medium-generation-radius", expectedStage: "world-start-task-dispatched" },
  { id: "medium-max-radius", expectedStage: "world-start-task-dispatched" },
  { id: "balanced-96-160-224", expectedStage: "world-start-task-dispatched" },
  { id: "balanced-96-192-256", expectedStage: "world-start-task-dispatched" },
  { id: "balanced-128-192-256", expectedStage: "world-start-task-dispatched" },
  { id: "balanced-96-128-192", expectedStage: "world-start-task-dispatched" },
  { id: "no-shared-memory", expectedStage: "world-start-task-dispatched" },
  { id: "await-startup", expectedStage: "world-start-task-awaited" },
  { id: "await-before-render-loop", expectedStage: "world-start-task-awaited-before-render-loop" },
  { id: "custom-task-result", expectedStage: "world-start-task-awaited-with-custom-result" },
];

for (const profile of profiles) {
  test(`Vlox controlled startup profile: ${profile.id}`, async ({ page }, testInfo) => {
    test.setTimeout(180000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const consoleMessages: Array<{ type: string; text: string }> = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("console", message => {
      consoleMessages.push({ type: message.type(), text: message.text() });
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(`vlox-lab.html?profile=${profile.id}`);
    await expect(page.locator("#restartVlox")).toBeVisible();
    await expect(page.locator("#copyVloxReport")).toBeVisible();
    await expect(page.locator("#vloxState")).toContainText(
      /Official Vlox baseline rendered|Vlox baseline failed/,
      { timeout: 150000 },
    );
    const result = await page.evaluate(() => (window as any).__VLOX_TEST__);
    console.log("VLOX_PROFILE_DIAGNOSTICS", JSON.stringify({
      profile: profile.id,
      report: result?.report,
      console: consoleMessages,
      pageErrors,
      consoleErrors,
    }));
    await testInfo.attach(`vlox-${profile.id}-report.json`, {
      body: Buffer.from(JSON.stringify({
        profile: profile.id,
        report: result?.report,
        console: consoleMessages,
        pageErrors,
        consoleErrors,
      }, null, 2)),
      contentType: "application/json",
    });
    await page.screenshot({
      path: `artifacts/vlox-${profile.id}.png`,
      fullPage: true,
    });

    expect(result?.report?.result).toMatch(/ready|failed/);
    expect(result?.report?.qualification).toBe("official-vlox-minimal-dve_box");
    expect(result?.report?.startup_profile).toBe(profile.id);
    expect(result?.report?.world_state?.voxel_registered).toBe(true);
    expect(result?.report?.world_state?.voxel_id).not.toBeNull();
    expect(result?.report?.world_state?.active_sector_count).toBeGreaterThan(0);
    expect(result?.report?.stages.map((stage: any) => stage.name)).toContain(profile.expectedStage);
    if (result?.ready) {
      expect(result?.report?.result).toBe("ready");
      expect(result?.report?.scene_mesh_count).toBeGreaterThan(0);
      expect(result?.report?.rendered_mesh_count).toBeGreaterThan(0);
      expect(result?.report?.rendered_vertex_count).toBeGreaterThan(0);
      expect(result?.report?.mesh_bounds?.length).toBeGreaterThan(0);
      if (profile.id === "terrain-heightmap") {
        const yValues = result.report.mesh_bounds.flatMap((mesh: any) => [mesh.min[1], mesh.max[1]]);
        expect(Math.max(...yValues) - Math.min(...yValues)).toBeGreaterThan(8);
      }
      expect(result?.report?.mesh_bounds?.every((mesh: any) =>
        mesh.name?.toLowerCase() !== "skybox" &&
        mesh.material?.toLowerCase() !== "skybox"
      )).toBe(true);
    } else {
      expect(result?.report?.error).toMatch(/no non-skybox voxel geometry|Awaited start-world task timed out before render loop/);
      expect(result?.report?.rendered_mesh_count).toBe(0);
    }

    const canvasBounds = await page.locator("#vloxCanvas").boundingBox();
    expect(canvasBounds?.width).toBeGreaterThan(200);
    expect(canvasBounds?.height).toBeGreaterThan(200);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors.filter(message => !/favicon/i.test(message))).toEqual([]);
  });
}
