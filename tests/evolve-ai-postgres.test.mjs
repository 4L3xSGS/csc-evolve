import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const adapter = readFileSync(new URL("../src/lib/evolve-ai/postgres-review-repository.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../db/migrations/20261019_evolve_ai_reviews.sql", import.meta.url), "utf8");
test("database queries use bound parameters", () => {
  assert.match(adapter, /tenant_id=\$1 AND id=\$2/);
  assert.match(adapter, /record->>'state'='pending_review'/);
});
test("database enforces tenant RLS", () => {
  assert.match(migration, /ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /FORCE ROW LEVEL SECURITY/);
  assert.match(migration, /app\.tenant_id/);
});
