import {defineConfig} from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "evolve-lifecycle-workspace.spec.mjs",
  timeout: 45_000,
  retries: 0,
  reporter: [["list"], ["html", {outputFolder:"test-results/lifecycle-html",open:"never"}]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  outputDir: "test-results/lifecycle-artifacts",
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100/workspace/ciclo",
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      EVOLVE_LIFECYCLE_HTTP_ENABLED: "false",
      EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED: "false",
      ASSESS_REVIEW_HTTP_ENABLED: "false",
      EVOLVE_BROWSER_TEST_MODE: "true",
      CI: "true",
    },
  },
});
