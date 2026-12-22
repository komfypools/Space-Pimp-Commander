import { expect, test } from "@playwright/test";

type GameState = {
  started: boolean;
  camera: { x: number; y: number; z: number };
  saloonDoorsOpen: boolean;
};

declare global {
  interface Window {
    __SPC_E2E__?: {
      getState: () => GameState;
      teleportToSaloon: () => void;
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

test("E opens the Loose Goose batwing doors when in range", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /enter the frontier/i }).click();
  await page.evaluate(() => window.__SPC_E2E__!.teleportToSaloon());
  await page.keyboard.press("e");

  await expect(page.locator("#toast")).toContainText("batwings swing wide");
  await expect.poll(() => page.evaluate(() => window.__SPC_E2E__?.getState().saloonDoorsOpen)).toBe(true);
});
