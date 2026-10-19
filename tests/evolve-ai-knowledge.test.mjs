import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const source = readFileSync(new URL("../src/lib/evolve-ai/knowledge.ts", import.meta.url), "utf8");
test("evidence retrieval is scoped and bounded", () => {
  assert.match(source, /findByIds\(tenantId/);
  assert.match(source, /requestedIds\.length > 20/);
  assert.match(source, /record\.tenantId !== tenantId/);
});
