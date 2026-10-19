import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const orchestrator = readFileSync(new URL("../src/lib/evolve-ai/orchestrator.ts", import.meta.url), "utf8");
const agents = readFileSync(new URL("../src/lib/evolve-ai/agents.ts", import.meta.url), "utf8");
test("orchestrator requires tenant and actor scope plus permissions", () => {
  for (const token of ["context.tenantId !== request.tenantId", "context.actorId !== request.actorId", "context.permissions.includes"]) assert.ok(orchestrator.includes(token));
});
test("only Execute and Optimize agents are registered", () => {
  assert.ok(agents.includes('"execute.execution"'));
  assert.ok(agents.includes('"optimize.opportunity"'));
  assert.ok(!agents.includes('"assess.'));
  assert.ok(!agents.includes('"monitor.'));
});
test("no external action is performed by first agents", () => {
  assert.ok(agents.includes("nenhuma operação externa foi executada"));
  assert.ok(agents.includes("requiresApproval: true"));
});
