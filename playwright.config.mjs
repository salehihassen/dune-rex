import { defineConfig, devices } from "@playwright/test";

// WebGL runs on SwiftShader (software GL) so the suite works on CI runners with no GPU.
const gl = { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };

// BASE_URL points the suite at an already-running server (e.g. the Docker image in CI) instead of scripts/serve.mjs.
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "tests",
  timeout: 120_000,
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: process.env.BASE_URL ? undefined : {
    command: "node scripts/serve.mjs",
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", testMatch: /(desktop|gameplay)\.spec\.mjs/, use: { ...devices["Desktop Chrome"], launchOptions: gl } },
    { name: "mobile", testMatch: /mobile\.spec\.mjs/, use: { ...devices["Pixel 7"], launchOptions: gl } },
  ],
});
