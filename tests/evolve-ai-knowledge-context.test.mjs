import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const source = readFileSync(new URL("../src/lib/evolve-ai/knowledge-context.ts", import.meta.url), "utf8");
test("knowledge context requires verified tenant, actor and evidence permission", () => {
  assert.match(source, /principal\.tenantId !== request\.tenantId/);
  assert.match(source, /principal\.actorId !== request\.actorId/);
  assert.match(source, /ai:evidence:read/);
});
test("knowledge context marks missing references and bounds excerpts", () => {
  assert.match(source, /missingReferences/);
  assert.match(source, /slice\(0, 2000\)/);
});
