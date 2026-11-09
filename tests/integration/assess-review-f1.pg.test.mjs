import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import pg from "pg";

function load(name) {
  const source = readFileSync(new URL("../../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020
  }}).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", js)(() => ({}), mod, mod.exports);
  return mod.exports;
}
const { createScopedPgTransactionRunner } = load("assess-review-pg-runner");
const { createF1AssessAuthorizationAdapters } = load("assess-review-f1-postgres");
const admin = new pg.Pool({ connectionString: process.env.PG_ADMIN_URL });
const runtime = new pg.Pool({ connectionString: process.env.PG_RUNTIME_URL });
const adapters = createF1AssessAuthorizationAdapters(createScopedPgTransactionRunner(runtime));
test.after(async () => { await runtime.end(); await admin.end(); });

test("real PostgreSQL: Auth0 subject resolves one active authorized tenant", async () => {
  assert.deepEqual(await adapters.membership.resolveReviewMembership("auth0|reviewer-f1"), {
    tenantId: "f1-tenant-a", reviewerId: "f1-reviewer-a", permissions: ["assess:review"]
  });
  assert.equal(await adapters.membership.resolveReviewMembership("auth0|unknown"), null);
  assert.equal(await adapters.membership.resolveReviewMembership("auth0|disabled"), null);
  assert.equal(await adapters.membership.resolveReviewMembership("auth0|ambiguous"), null);
});
test("real PostgreSQL: objective permission is scoped by tenant and reviewer", async () => {
  assert.equal(await adapters.objectives.objectiveBelongsToTenantAndReviewer(
    "f1-tenant-a", "f1-obj-a", "f1-reviewer-a"), true);
  assert.equal(await adapters.objectives.objectiveBelongsToTenantAndReviewer(
    "f1-tenant-b", "f1-obj-a", "f1-reviewer-a"), false);
  assert.equal(await adapters.objectives.objectiveBelongsToTenantAndReviewer(
    "f1-tenant-a", "f1-obj-a", "f1-reviewer-other"), false);
});
test("real PostgreSQL: every evidence ref must be active and objective-scoped", async () => {
  assert.equal(await adapters.evidence.evidenceBelongsToObjective(
    "f1-tenant-a", "f1-obj-a", ["f1-ev-1", "f1-ev-2"]), true);
  assert.equal(await adapters.evidence.evidenceBelongsToObjective(
    "f1-tenant-a", "f1-obj-a", ["f1-ev-1", "f1-ev-other"]), false);
  assert.equal(await adapters.evidence.evidenceBelongsToObjective(
    "f1-tenant-b", "f1-obj-a", ["f1-ev-1"]), false);
  assert.equal(await adapters.evidence.evidenceBelongsToObjective(
    "f1-tenant-a", "f1-obj-a", ["f1-ev-1", "f1-ev-1"]), false);
});
test("real PostgreSQL: RLS denies reads without scoped transaction context", async () => {
  const client = await runtime.connect();
  try {
    for (const table of ["f1_assess_memberships", "f1_assess_objective_reviewers",
      "f1_assess_objective_evidence"]) {
      const result = await client.query("SELECT count(*)::int AS n FROM " + table);
      assert.equal(result.rows[0].n, 0);
    }
  } finally { client.release(); }
});
