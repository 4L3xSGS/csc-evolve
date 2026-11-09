import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../src/lib/assess-review-f1-postgres.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function("require", "module", "exports", js)(() => ({}), mod, mod.exports);
const { createF1AssessAuthorizationAdapters } = mod.exports;
function setup(handler) {
  const calls = [];
  const runner = { transaction: async (tenant, actor, fn) => {
    calls.push({ tenant, actor });
    return fn({ query: async (sql, values) => handler(sql, values) });
  }};
  return { calls, adapters: createF1AssessAuthorizationAdapters(runner) };
}
test("Auth0 subject is scoped in RLS context and returns verified single membership", async () => {
  const { calls, adapters } = setup(async (_sql, values) => {
    assert.deepEqual(values, ["auth0|subject-1"]);
    return { rows: [{ tenant_id: "t1", reviewer_id: "r1" }] };
  });
  assert.deepEqual(await adapters.membership.resolveReviewMembership("auth0|subject-1"),
    { tenantId: "t1", reviewerId: "r1", permissions: ["assess:review"] });
  assert.deepEqual(calls, [{ tenant: "identity-lookup", actor: "auth0|subject-1" }]);
});
test("ambiguous Auth0 memberships fail closed", async () => {
  const { adapters } = setup(async () => ({ rows: [
    { tenant_id: "t1", reviewer_id: "r1" }, { tenant_id: "t2", reviewer_id: "r2" }] }));
  assert.equal(await adapters.membership.resolveReviewMembership("auth0|subject-1"), null);
});
test("objective authorization uses tenant and reviewer scoped transaction", async () => {
  const { calls, adapters } = setup(async (_sql, values) => {
    assert.deepEqual(values, ["t1", "o1", "r1"]);
    return { rows: [{ allowed: true }] };
  });
  assert.equal(await adapters.objectives.objectiveBelongsToTenantAndReviewer("t1", "o1", "r1"), true);
  assert.deepEqual(calls, [{ tenant: "t1", actor: "r1" }]);
});
test("all requested evidence must belong to objective", async () => {
  const { adapters } = setup(async (_sql, values) => {
    assert.deepEqual(values, ["t1", "o1", ["e1", "e2"]]);
    return { rows: [{ matches: 1 }] };
  });
  assert.equal(await adapters.evidence.evidenceBelongsToObjective("t1", "o1", ["e1", "e2"]), false);
  assert.equal(await adapters.evidence.evidenceBelongsToObjective("t1", "o1", ["e1", "e1"]), false);
});
