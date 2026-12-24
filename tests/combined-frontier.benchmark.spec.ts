import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

type CampaignReport = {
  build_id: string;
  measurement_complete: boolean;
  pass: string | null;
  duration_ms: number | null;
  fps_avg: number | null;
  fps_min: number | null;
  frame_time_p50_ms: number | null;
  frame_time_p95_ms: number | null;
  run_history: Array<{
    pass?: string;
    profile?: string;
    tier?: string;
    avgFps?: number;
    p95Ms?: number;
  }>;
  campaign_summary: Array<{
    pass?: string;
    profile?: string;
    tier?: string;
    avgFps?: number;
    p95Ms?: number;
  }>;
  features: {
    campaignDestruction?: {
      separateCraterEdits: number;
      removedVoxels: number;
      chunkRemeshOperations: number;
      verified: boolean;
    };
  };
  errors: string[];
};

test("one-touch complete campaign runs all nine stages, verifies destruction, and emits a report", async ({ page }) => {
  // Eight 15-second measurements plus scene builds and localized terrain edits.
  test.setTimeout(8 * 60_000);
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  // Keep navigation relative to Playwright's configured /Space-Pimp-Commander/ base.
  // A leading slash incorrectly navigates to the domain root on GitHub Pages.
  await page.goto("combined-frontier.html");
  await expect(page.locator("#status")).toContainText(/Renderer ready/, { timeout: 60_000 });

  const campaignButton = page.getByRole("button", { name: /run complete campaign/i });
  await expect(campaignButton).toBeEnabled();
  await campaignButton.click();

  await expect(page.locator("#status")).toContainText(/COMPLETE CAMPAIGN (FINISHED|FAILED)/i, {
    timeout: 7 * 60_000,
    useInnerText: true,
  });
  const finalStatus = await page.locator("#status").innerText();
  if (/COMPLETE CAMPAIGN FAILED/i.test(finalStatus)) throw new Error(finalStatus);

  const raw = await page.locator("#report").textContent();
  if (!raw) throw new Error("The completed campaign did not produce a report.");
  const report = JSON.parse(raw) as CampaignReport;

  const artifactDir = resolve(process.cwd(), "test-results");
  mkdirSync(artifactDir, { recursive: true });
  writeFileSync(resolve(artifactDir, "combined-frontier-campaign.json"), JSON.stringify({
    captured_at: new Date().toISOString(),
    runner: "GitHub Actions Chromium",
    device_specific_mobile_performance: false,
    report,
    page_errors: pageErrors,
  }, null, 2));

  expect(report.measurement_complete).toBe(true);
  expect(report.run_history).toHaveLength(9);
  expect(report.campaign_summary).toHaveLength(9);
  expect(report.run_history.map(stage => stage.tier)).toEqual([
    "high", "high", "high", "high", "high", "high", "ultra", "extreme", "max",
  ]);
  expect(report.run_history.map(stage => stage.profile)).toEqual([
    "full", "baseline", "standard", "shadows", "lights", "volumetric", "full", "full", "full",
  ]);
  expect(report.run_history.every(stage => (stage.avgFps ?? 0) > 0)).toBe(true);
  expect(report.run_history.every(stage => (stage.p95Ms ?? 0) > 0)).toBe(true);
  expect(report.features.campaignDestruction?.separateCraterEdits).toBe(5);
  expect(report.features.campaignDestruction?.verified).toBe(true);
  expect(report.features.campaignDestruction?.removedVoxels).toBeGreaterThan(0);
  expect(pageErrors, "uncaught browser errors during complete campaign").toEqual([]);
});

test("deep matrix automatically benchmarks every world tier and rendering profile", async ({ page }) => {
  test.skip(process.env.SPC_DEEP_BENCHMARK !== "true", "deep tier/effects matrix runs nightly and on manual dispatch");
  test.setTimeout(12 * 60_000);
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("combined-frontier.html");
  await expect(page.locator("#status")).toContainText(/Renderer ready/, { timeout: 60_000 });

  const results: Array<{ tier: string; profile: string; report: CampaignReport }> = [];
  const waitForPass = async (previousRunId: string | null) => {
    await expect.poll(async () => {
      const raw = await page.locator("#report").textContent();
      try { const r = JSON.parse(raw || "{}"); return !!r.run_id && r.run_id !== previousRunId; }
      catch { return false; }
    }, { timeout: 120_000, intervals: [500, 1000, 2000] }).toBe(true);
    await expect.poll(async () => {
      try { return JSON.parse(await page.locator("#report").textContent() || "{}").measurement_complete === true; }
      catch { return false; }
    }, { timeout: 90_000, intervals: [500, 1000, 2000] }).toBe(true);
    const raw = await page.locator("#report").textContent();
    if (!raw) throw new Error("Benchmark report missing after completed pass.");
    const report = JSON.parse(raw) as CampaignReport;
    expect(report.fps_avg, report.pass || "average FPS missing").toBeGreaterThan(0);
    expect(report.frame_time_p95_ms, report.pass || "p95 frame time missing").toBeGreaterThan(0);
    expect(report.errors, report.pass || "benchmark reported errors").toEqual([]);
    const history = report.run_history;
    results.push({ tier: history[history.length - 1]?.tier || "unknown", profile: history[history.length - 1]?.profile || "unknown", report });
  };
  const startButton = async (selector: string) => {
    const previous = await page.locator("#report").textContent();
    let previousId: string | null = null;
    try { previousId = JSON.parse(previous || "{}").run_id || null; } catch {}
    await page.locator(selector).click();
    await waitForPass(previousId);
  };

  await startButton("#profileBase");
  for (const selector of ["#ultra", "#extreme", "#max"]) await startButton(selector);
  await startButton("#high");
  for (const selector of ["#profileShadows", "#profileLights", "#profileVls", "#profileFull"]) await startButton(selector);
  await page.locator("#profileBase").click();
  await expect.poll(async () => {
    try { return JSON.parse(await page.locator("#report").textContent() || "{}").measurement_complete === true; }
    catch { return false; }
  }, { timeout: 90_000 }).toBe(true);
  await page.locator("#fxPbr").uncheck();
  await startButton("#high");
  await page.locator("#profileBase").click();
  await expect.poll(async () => {
    try { return JSON.parse(await page.locator("#report").textContent() || "{}").measurement_complete === true; }
    catch { return false; }
  }, { timeout: 90_000 }).toBe(true);
  await page.locator("#fxParticles").check();
  await startButton("#high");
  await startButton("#high");
  for (const selector of ["#ultra", "#extreme", "#max"]) {
    await startButton(selector);
    await startButton("#profileFull");
  }

  const artifactDir = resolve(process.cwd(), "test-results");
  mkdirSync(artifactDir, { recursive: true });
  writeFileSync(resolve(artifactDir, "combined-frontier-deep-matrix.json"), JSON.stringify({
    captured_at: new Date().toISOString(),
    runner: "GitHub Actions Chromium",
    device_specific_mobile_performance: false,
    pass_count: results.length,
    results,
    page_errors: pageErrors,
  }, null, 2));
  expect(results.length).toBeGreaterThanOrEqual(13);
  expect(pageErrors, "uncaught browser errors during deep matrix").toEqual([]);
});
