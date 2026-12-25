import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: ["technology-lab*.spec.ts", "vlox-runtime.spec.ts"],
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:4174/Space-Pimp-Commander/", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 4174 --strictPort --mode lab",
    url: "http://127.0.0.1:4174/Space-Pimp-Commander/",
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
