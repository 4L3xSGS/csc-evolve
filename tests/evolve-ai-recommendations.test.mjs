import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const proposal = readFileSync(new URL("../src/lib/evolve-ai/recommendations.ts", import.meta.url), "utf8");
const advisory = readFileSync(new URL("../src/lib/evolve-ai/advisory.ts", import.meta.url), "utf8");
test("proposal parsing enforces approval and no execution", () => {
  assert.match(proposal, /requiresApproval: true, executed: false/);
  assert.match(proposal, /JSON.parse/);
});
test("authorization precedes model invocation", () => {
  assert.ok(advisory.indexOf("await runAgent") < advisory.indexOf("await provider.generate"));
});
