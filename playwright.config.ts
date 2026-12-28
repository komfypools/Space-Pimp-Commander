import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  // Babylon/WebGL scenes are memory- and GPU-intensive in the hosted runner.
  // Serializing browser contexts avoids starving the renderer and hanging input/evaluate calls.
  workers: process.env.CI ? 1 : undefined,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:4173/Space-Pimp-Commander/",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions: { args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
      grepInvert: /mobile touch controls move, look, and trigger game actions/,
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" },
      grep: /mobile touch controls move, look, and trigger game actions/,
    },
  ],
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --mode e2e",
    url: "http://127.0.0.1:4173/Space-Pimp-Commander/",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
