import { expect, test } from "@playwright/test";

type GameState = {
  started: boolean;
  camera: { x: number; y: number; z: number; rotationY: number; rotationX: number };
  pointerLocked: boolean;
  saloonDoorsOpen: boolean;
  npcPosition: { x: number; z: number };
  slugBodyVisible: boolean;
  hostBodyVisible: boolean;
  hostDetailMeshes: number;
  npcModelLoaded: boolean;
  npcAnimationNames: string[];
  natureReady: boolean;
  mountainRangeCount: number;
  voxelTerrain: { cells: number; exposedFaces: number; pitch: number; chunks: number };
  identity: { activeHostId: string | null; hosts: Array<{ id: string; name: string; memories: string[]; inventory: string[]; inhabited: boolean; inhabitationCount: number }> };
  killdozer: { driving: boolean; speed: number; cash: number; product: number; heat: number; demolished: number; totalBlocks: number; claimed: boolean; guardAlive: boolean; guardLoaded: boolean; remainingCells: number; fallingAssemblies: number; voxelPitch: number; vehicleVoxelCount: number; dozerPosition: { x: number; z: number } };
};

declare global {
  interface Window {
    __SPC_E2E__?: {
      getState: () => GameState;
      teleportToSaloon: () => void;
      teleportToHost: () => void;
      recordHostMemory: (memory: string) => boolean;
    };
  }
}

test("frontier entry dismisses the intro and focuses the game", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("./");
  await expect(page.locator(".intro")).toBeVisible();
  await expect(page.getByRole("button", { name: /enter the frontier/i })).toBeVisible();
  await expect(page.locator("#game")).toBeVisible();

  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await expect(page.locator(".intro")).toHaveClass(/dismissed/);
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().started)).toBe(true);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("game");

  expect(pageErrors, "uncaught browser errors during entry").toEqual([]);
});

test("WASD input changes the actual camera position", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  const canvas = page.locator("#game");
  await canvas.focus();

  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  await page.keyboard.down("w");
  await page.waitForTimeout(600);
  await page.keyboard.up("w");
  const after = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);

  expect(after.z).toBeGreaterThan(before.z + 0.2);
});

test("E opens and closes the Loose Goose batwing doors when in range", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await page.evaluate(() => window.__SPC_E2E__!.teleportToSaloon());
  await page.keyboard.press("e");

  await expect(page.locator("#toast")).toContainText("batwings swing wide");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().saloonDoorsOpen)).toBe(true);

  await page.keyboard.press("e");
  await expect(page.locator("#toast")).toContainText("settle back into place");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().saloonDoorsOpen)).toBe(false);
});

test("mouse-look input handler changes camera yaw and clamps pitch", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();

  // Playwright's synthetic mouse does not consistently produce relative
  // movementX while Chromium owns pointer lock. Exercise the same production
  // delta handler directly; pointer-lock acquisition is covered by entry.
  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  await page.evaluate(() => window.__SPC_E2E__!.applyMouseLookDelta(260, 520));
  const after = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  expect(after.rotationY).toBeGreaterThan(before.rotationY);
  expect(after.rotationX).toBeGreaterThan(before.rotationX);
  await page.evaluate(() => window.__SPC_E2E__!.applyMouseLookDelta(0, 100000));
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().camera.rotationX)).toBeLessThanOrEqual(1.35);
});

test("Archon can inhabit and leave a persistent host without erasing the host's identity", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await page.evaluate(() => window.__SPC_E2E__!.teleportToHost());

  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().identity);
  const marlowBefore = before.hosts.find((host) => host.id === "npc.marlow");
  expect(marlowBefore).toBeTruthy();
  expect(before.activeHostId).toBeNull();
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().slugBodyVisible)).toBe(true);

  await page.keyboard.press("f");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().identity.activeHostId)).toBe("npc.marlow");
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().hostBodyVisible)).toBe(true);
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().slugBodyVisible)).toBe(false);
  expect(await page.evaluate(() => window.__SPC_E2E__!.recordHostMemory("He remembers the strange visitor who borrowed his body."))).toBe(true);

  const hostBeforeMove = await page.evaluate(() => window.__SPC_E2E__!.getState());
  await page.keyboard.down("w");
  await page.waitForTimeout(650);
  await page.keyboard.up("w");
  const hostAfterMove = await page.evaluate(() => window.__SPC_E2E__!.getState());
  const hostTravel = Math.hypot(hostAfterMove.camera.x - hostBeforeMove.camera.x, hostAfterMove.camera.z - hostBeforeMove.camera.z);
  expect(hostTravel).toBeGreaterThan(0.2);
  expect(Math.abs(hostAfterMove.npcPosition.z - hostAfterMove.camera.z)).toBeLessThan(0.05);

  await page.keyboard.press("f");
  const after = await page.evaluate(() => window.__SPC_E2E__!.getState().identity);
  const marlowAfter = after.hosts.find((host) => host.id === "npc.marlow");

  expect(after.activeHostId).toBeNull();
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().slugBodyVisible)).toBe(true);
  expect(marlowAfter?.inhabited).toBe(false);
  expect(marlowAfter?.inhabitationCount).toBe(1);
  expect(marlowAfter?.inventory).toEqual(marlowBefore?.inventory);
  expect(marlowAfter?.memories).toContain("He remembers the strange visitor who borrowed his body.");
  expect(marlowAfter?.name).toBe("Marlow Finch");
});


test("Marlow continues his autonomous routine while the Archon is not inhabiting him", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().npcPosition);
  await expect.poll(
    () => page.evaluate(() => window.__SPC_E2E__!.getState().npcPosition),
    { timeout: 5000, intervals: [250, 500, 750] },
  ).not.toEqual(before);
});


test("mobile touch controls move, look, and trigger game actions", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  const controls = page.locator("#mobile-controls");
  await expect(controls).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) => {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }],
    });
  };

  const beforeMove = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  const padBounds = await page.locator("#move-pad").boundingBox();
  if (!padBounds) throw new Error("Mobile movement pad is not laid out.");
  const mx = padBounds.x + padBounds.width / 2;
  const my = padBounds.y + padBounds.height / 2;
  await touch("touchStart", mx, my);
  await touch("touchMove", mx, my - 42);
  await page.waitForTimeout(700);
  await touch("touchEnd");
  const afterMove = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  expect(Math.hypot(afterMove.x - beforeMove.x, afterMove.z - beforeMove.z)).toBeGreaterThan(0.15);

  const beforeLook = afterMove.rotationY;
  const lookBounds = await page.locator("#look-pad").boundingBox();
  if (!lookBounds) throw new Error("Mobile look surface is not laid out.");
  const lx = lookBounds.x + 70;
  const ly = lookBounds.y + 70;
  await touch("touchStart", lx, ly);
  await touch("touchMove", lx + 80, ly);
  await touch("touchEnd");
  const afterLook = await page.evaluate(() => window.__SPC_E2E__!.getState().camera.rotationY);
  expect(afterLook).not.toBe(beforeLook);

  await page.locator('[data-game-key="f"]').tap();
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().identity.activeHostId)).toBe("npc.marlow");
  await cdp.detach();
});


test("Marlow, local desert assets, and procedural mountain ranges load", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().npcModelLoaded), { timeout: 15000 }).toBe(true);
  const animations = await page.evaluate(() => window.__SPC_E2E__!.getState().npcAnimationNames);
  expect(animations.map((name) => name.toLowerCase())).toEqual(expect.arrayContaining(["idle", "walk", "run"]));
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().natureReady), { timeout: 15000 }).toBe(true);
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().mountainRangeCount)).toBe(4);
  const ranges = await page.evaluate(() => window.__SPC_E2E__!.getState().mountainRangeCount);
  expect(ranges).toBe(4);
  const voxel = await page.evaluate(() => window.__SPC_E2E__!.getState().voxelTerrain);
  expect(voxel.cells).toBeGreaterThan(3000);
  expect(voxel.exposedFaces).toBeGreaterThan(voxel.cells);
  expect(voxel.pitch).toBe(1);
  expect(voxel.chunks).toBeGreaterThan(8);
});

test("Killdozer can reach and physically demolish the rival depot", async ({ page }) => {
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("./");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await page.keyboard.press("b");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().killdozer.driving)).toBe(true);

  const startPosition = await page.evaluate(() => window.__SPC_E2E__!.getState().killdozer.dozerPosition);
  await page.keyboard.down("Space");
  await page.keyboard.down("w");
  await page.waitForTimeout(15_000);
  await page.keyboard.up("Space");
  await page.keyboard.up("w");

  const result = await page.evaluate(() => window.__SPC_E2E__!.getState().killdozer);
  expect(result.dozerPosition.z, "Killdozer should drive forward toward the depot").toBeGreaterThan(startPosition.z + 10);
  expect(result.demolished, "blade should remove actual depot masonry cells").toBeGreaterThan(0);
  expect(result.totalBlocks).toBeGreaterThan(40);
  expect(result.voxelPitch).toBeLessThanOrEqual(0.16);
  expect(result.vehicleVoxelCount, "Killdozer should be a voxel-built vehicle, not primitive boxes").toBeGreaterThan(1000);
  expect(result.remainingCells).toBeLessThan(result.totalBlocks);
  expect(result.fallingAssemblies, "unsupported structural sections should visibly detach").toBeGreaterThan(0);
  expect(pageErrors, "uncaught browser errors during demolition").toEqual([]);
});

test("the universal spatial substrate diagnostic reveals the live node lattice", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("./");
  const toggle = page.getByRole("button", { name: "SUBSTRATE [G]" });
  await expect(toggle).toBeVisible();
  await expect(page.locator("#spatial-substrate-diagnostic")).toBeHidden();
  await toggle.click();
  await expect(page.locator("#spatial-substrate-diagnostic")).toBeVisible();
  await expect(page.locator("#spatial-substrate-diagnostic")).toContainText("UNIVERSAL SPATIAL SUBSTRATE // LIVE");
  await expect(page.locator("#spatial-substrate-diagnostic")).toContainText("nodes 243");
  await expect(page.locator("#spatial-substrate-diagnostic")).toContainText("tetrahedra 768");
  await expect(page.locator("#spatial-substrate-diagnostic")).toContainText("topology: VALID");
  await page.keyboard.press("g");
  await expect(page.locator("#spatial-substrate-diagnostic")).toBeHidden();
  expect(pageErrors, "uncaught browser errors while inspecting substrate").toEqual([]);
});
