import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "vlox-lab.spec.ts",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  timeout: 150000,
  use: {
    baseURL: "http://127.0.0.1:4175/Space-Pimp-Commander/",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"] },
    ...devices["Desktop Chrome"]
  },
  webServer: {
    command: "npx vite --host 127.0.0.1 --port 4175 --strictPort --mode lab",
    url: "http://127.0.0.1:4175/Space-Pimp-Commander/",
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
