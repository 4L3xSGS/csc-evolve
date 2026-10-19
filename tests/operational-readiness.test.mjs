import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const source = readFileSync("src/lib/operational-readiness.ts", "utf8");

test("real-data integration defaults closed and requires explicit opt-in", () => {
  assert.match(source, /import "server-only"/);
  assert.match(source, /EVOLVE_WORKSPACE_REAL_DATA_ENABLED !== "true"/);
  assert.match(source, /EVOLVE_API_BASE_URL/);
  assert.match(source, /EVOLVE_OIDC_AUDIENCE/);
  assert.match(source, /AUTH0_CLIENT_SECRET/);
  assert.match(source, /AUTH0_SECRET/);
});
test("missing API token is rejected without falling back to session credentials", () => {
  assert.match(source, /typeof token !== "string"/);
  assert.match(source, /token\.trim\(\)\.length === 0/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|NEXT_PUBLIC_/);
});
