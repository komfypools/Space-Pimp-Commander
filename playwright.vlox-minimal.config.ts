import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: ["vlox-minimal.spec.ts"],
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  outputDir: "test-results/vlox-minimal",
  use: {
    baseURL: "http://127.0.0.1:4174/Space-Pimp-Commander/",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium-production-build", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4174 --strictPort",
    url: "http://127.0.0.1:4174/Space-Pimp-Commander/",
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
