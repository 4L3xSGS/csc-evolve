import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./tests/browser",
 testMatch:"journey-methodology-responsive.spec.mjs",
 timeout:60000,
 workers:1,
 retries:1,
 reporter:[["list"],["html",{outputFolder:"test-results/methodology-html",open:"never"}]],
 use:{baseURL:"http://127.0.0.1:3219",trace:"retain-on-failure",screenshot:"only-on-failure"},
 webServer:{command:"npm run start -- --hostname 127.0.0.1 --port 3219",url:"http://127.0.0.1:3219",reuseExistingServer:false,timeout:120000},
 outputDir:"test-results/methodology-artifacts",
});
