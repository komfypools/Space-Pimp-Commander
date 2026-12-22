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
  natureReady: boolean;
  mountainRangeCount: number;
  identity: { activeHostId: string | null; hosts: Array<{ id: string; name: string; memories: string[]; inventory: string[]; inhabited: boolean; inhabitationCount: number }> };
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

  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await page.evaluate(() => window.__SPC_E2E__!.teleportToSaloon());
  await page.keyboard.press("e");

  await expect(page.locator("#toast")).toContainText("batwings swing wide");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().saloonDoorsOpen)).toBe(true);

  await page.keyboard.press("e");
  await expect(page.locator("#toast")).toContainText("settle back into place");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().saloonDoorsOpen)).toBe(false);
});

test("mouse movement changes the actual camera look direction", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();

  // Entry requests pointer lock directly from the user's click. Verify that
  // the browser granted it before interpreting mouse movement as game input.
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().pointerLocked)).toBe(true);

  const canvas = page.locator("#game");
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("Game canvas has no visible bounds.");

  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().camera.rotationY);
  await page.mouse.move(bounds.x + bounds.width / 2 + 140, bounds.y + bounds.height / 2, { steps: 8 });

  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().camera.rotationY)).not.toBe(before);
});

test("Archon can inhabit and leave a persistent host without erasing the host's identity", async ({ page }) => {
  await page.goto("/");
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
  expect(hostAfterMove.camera.z).toBeGreaterThan(hostBeforeMove.camera.z + 0.2);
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
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  const before = await page.evaluate(() => window.__SPC_E2E__!.getState().npcPosition);
  await expect.poll(
    () => page.evaluate(() => window.__SPC_E2E__!.getState().npcPosition),
    { timeout: 5000, intervals: [250, 500, 750] },
  ).not.toEqual(before);
});


test("mobile touch controls move, look, and trigger game actions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  const controls = page.locator("#mobile-controls");
  await expect(controls).toBeVisible();
  const beforeMove = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  const pad = page.locator("#move-pad");
  const bounds = await pad.boundingBox();
  if (!bounds) throw new Error("Mobile movement pad is not laid out.");
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2 - 42, { steps: 5 });
  await page.waitForTimeout(700);
  await page.mouse.up();
  const afterMove = await page.evaluate(() => window.__SPC_E2E__!.getState().camera);
  expect(afterMove.z).toBeGreaterThan(beforeMove.z + 0.15);

  const beforeLook = afterMove.rotationY;
  const look = page.locator("#look-pad");
  const lookBounds = await look.boundingBox();
  if (!lookBounds) throw new Error("Mobile look surface is not laid out.");
  await page.mouse.move(lookBounds.x + 70, lookBounds.y + 70);
  await page.mouse.down();
  await page.mouse.move(lookBounds.x + 150, lookBounds.y + 70, { steps: 5 });
  await page.mouse.up();
  const afterLook = await page.evaluate(() => window.__SPC_E2E__!.getState().camera.rotationY);
  expect(afterLook).not.toBe(beforeLook);

  await page.locator('[data-game-key="f"]').tap();
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().identity.activeHostId)).toBe("npc.marlow");
});


test("Marlow, local desert assets, and procedural mountain ranges load", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().hostDetailMeshes)).toBeGreaterThan(18);
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__!.getState().natureReady), { timeout: 15000 }).toBe(true);
  expect(await page.evaluate(() => window.__SPC_E2E__!.getState().mountainRangeCount)).toBe(4);
  const ranges = await page.evaluate(() => window.__SPC_E2E__!.getState().mountainRangeCount);
  expect(ranges).toBe(4);
});

test("the universal spatial substrate diagnostic reveals the live node lattice", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/");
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
