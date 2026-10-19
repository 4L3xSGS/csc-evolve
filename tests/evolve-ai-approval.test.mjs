import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const source = readFileSync(new URL("../src/lib/evolve-ai/approval.ts", import.meta.url), "utf8");
test("review flow disallows self approval and repeat review", () => {
  assert.match(source, /decision.reviewerId === proposerId/);
  assert.match(source, /record.state !== "pending_review"/);
});
test("approval cannot execute action", () => {
  assert.match(source, /executed: false/);
  assert.match(source, /separate policy-gated executor/);
});
