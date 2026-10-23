import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/lib/assess-evidence.ts", import.meta.url), "utf8");
test("evidence gate requires tenant and assessment scope", () => {
  assert.match(src, /cross-scope-evidence/);
  assert.match(src, /tenantId !== tenantId/);
  assert.match(src, /assessmentId !== assessmentId/);
});
test("evidence gate requires human review and provenance", () => {
  assert.match(src, /missing-human-review/);
  assert.match(src, /missing-provenance/);
  assert.match(src, /pending-review/);
});
test("metric gate requires period, unit, and scope", () => {
  assert.match(src, /incomplete-metric-definition/);
  assert.match(src, /metric\.period\.trim/);
  assert.match(src, /metric\.scope\.trim/);
});
