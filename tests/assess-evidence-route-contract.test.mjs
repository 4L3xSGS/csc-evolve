import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const list = readFileSync("src/app/api/organizations/[tenantId]/assessments/[assessmentId]/evidence/route.ts", "utf8");
const review = readFileSync("src/app/api/organizations/[tenantId]/assessments/[assessmentId]/evidence/[evidenceId]/review/route.ts", "utf8");
const driver = readFileSync("src/lib/assess-evidence-postgres.ts", "utf8");
const store = readFileSync("src/lib/assess-evidence-sql.ts", "utf8");

test("evidence API resolves trusted identity and uses the shared database", () => {
  for (const route of [list, review]) {
    assert.match(route, /resolveEvidenceAccess\(/);
    assert.match(route, /createEvidenceAuthorizationProvider\(/);
    assert.match(route, /getPostgresEvidenceDatabase\(\)/);
    assert.doesNotMatch(route, /createPostgresEvidenceDatabase\(/);
    assert.match(route, /export const runtime = "nodejs"/);
  }
});
test("review endpoint enforces reviewer permission and conditional update", () => {
  assert.match(review, /permissions\.includes\("evidence:review"\)/);
  assert.match(review, /updateReview\(/);
  assert.match(review, /status: 409/);
  assert.match(store, /payload->>'review'='pending'/);
  assert.match(store, /set_config\('app\.actor_id'/);
  assert.match(store, /set_config\('app\.tenant_id'/);
});
test("database connection pool is bounded and shared by process", () => {
  assert.match(driver, /max: 5/);
  assert.match(driver, /let sharedEvidenceDatabase/);
  assert.match(driver, /sharedEvidenceDatabase \?\?=/);
});
