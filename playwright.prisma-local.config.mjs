import { defineConfig } from "@playwright/test";

// Isolated GitHub Actions service only. Never fall back to a remote URL or a real session.
const origin = "https://127.0.0.1:3116";
const runtime = process.env.PG_RUNTIME_URL;
if (process.env.CI !== "true" || process.env.VERCEL || process.env.EVOLVE_PRISMA_LOCAL_BROWSER !== "1" ||
    runtime !== "postgresql://evolve_review_runtime:isolated_test_only@localhost:5432/prisma_test") {
  throw Error("PRISMA local requer CI com o serviço PostgreSQL descartável.");
}

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: ["prisma-maturity-workspace.spec.mjs","prisma-deliveries.spec.mjs"],
  timeout: 90_000,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {baseURL:origin, trace:"off", video:"off", screenshot:"off"},
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3116 --experimental-https ' +
      '--experimental-https-key "$RUNNER_TEMP/prisma-local.key" --experimental-https-cert "$RUNNER_TEMP/prisma-local.crt"',
    url: origin+"/workspace/prisma",
    ignoreHTTPSErrors: true,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      CI:"true", EVOLVE_CI_AUTH0_MOCK:"true", EVOLVE_CI_ISOLATED_PG16:"true",
      AUTH0_DOMAIN:"test.invalid", AUTH0_CLIENT_ID:"isolated-local", AUTH0_CLIENT_SECRET:"isolated-local",
      AUTH0_SECRET:"0".repeat(64), APP_BASE_URL:origin, ASSESS_REVIEW_ALLOWED_ORIGIN:origin,
      ASSESS_REVIEW_DATABASE_URL:runtime, EVOLVE_PRISMA_RADAR_PILOT_ENABLED:"true",
      EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION:"", EVOLVE_PRISMA_IMPROVEMENTS_ENABLED:"false",
      EVOLVE_DELIVERY_ENABLED:"true",EVOLVE_PRIVATE_LIBRARY_ENABLED:"true",EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED:"true",
    },
  },
});
