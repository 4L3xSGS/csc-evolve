import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "**/*.spec.mjs",
  timeout: 45_000,
  retries: 0,
  reporter: [["list"], ["html", { outputFolder: "test-results/homologation-report", open: "never" }]],
  use: {
    baseURL: process.env.EVOLVE_HOMOLOG_BASE_URL ?? "https://csc-evolve.vercel.app",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ignoreHTTPSErrors: false,
  },
  outputDir: "test-results/playwright-artifacts",
});
