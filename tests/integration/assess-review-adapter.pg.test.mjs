import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import pg from "pg";

const modules = new Map();
function load(name) {
  if (modules.has(name)) return modules.get(name).exports;
  const source = readFileSync(new URL("../../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020
  } }).outputText;
  const mod = { exports: {} };
  modules.set(name, mod);
  new Function("require", "module", "exports", js)(
    path => load(path.replace("./", "")), mod, mod.exports);
  return mod.exports;
}
const { createScopedPgTransactionRunner } = load("assess-review-pg-runner");
const { createPgAssessReviewAuditStore } = load("assess-review-postgres");
const admin = new pg.Pool({ connectionString: process.env.PG_ADMIN_URL });
const runtime = new pg.Pool({ connectionString: process.env.PG_RUNTIME_URL });
const store = createPgAssessReviewAuditStore(createScopedPgTransactionRunner(runtime));
const base = {
  tenantId: "tenant-ts-e2e", reviewerId: "reviewer-ts-e2e",
  objectiveId: "obj-ts-e2e", decision: "approved",
  rationale: "Evidence reviewed", recommendationFingerprint: "sha256-ts-e2e",
  evidenceRefs: ["ev-1"], idempotencyKey: "ts-e2e-unique"
};
test.after(async () => { await runtime.end(); await admin.end(); });

test("real adapter returns original receipt without duplicating audit", async () => {
  const original = await store.saveDecisionAndAuditAtomically(base);
  assert.ok(original.recordId && original.auditId);
  assert.deepEqual(await store.saveDecisionAndAuditAtomically(base), original);
  const counts = await admin.query(
    `SELECT (SELECT count(*)::int FROM assess_review_decisions WHERE tenant_id=$1 AND idempotency_key=$2) AS decisions,
            (SELECT count(*)::int FROM assess_review_audit WHERE tenant_id=$1 AND review_id=$3) AS audits`,
    [base.tenantId, base.idempotencyKey, original.recordId]);
  assert.deepEqual(counts.rows[0], { decisions: 1, audits: 1 });
  await assert.rejects(
    store.saveDecisionAndAuditAtomically({ ...base, rationale: "Tampered rationale" }),
    /payload differs/);
  await assert.rejects(
    store.saveDecisionAndAuditAtomically({ ...base, reviewerId: "reviewer-other" }),
    /receipt unavailable/);
});

test("real concurrent adapter calls converge on one receipt", async () => {
  const input = { ...base, idempotencyKey: "ts-e2e-race" };
  const results = await Promise.all(Array.from({ length: 6 }, () =>
    store.saveDecisionAndAuditAtomically(input)));
  for (const result of results) assert.deepEqual(result, results[0]);
  const counts = await admin.query(
    `SELECT (SELECT count(*)::int FROM assess_review_decisions WHERE tenant_id=$1 AND idempotency_key=$2) AS decisions,
            (SELECT count(*)::int FROM assess_review_audit WHERE tenant_id=$1 AND review_id=$3) AS audits`,
    [input.tenantId, input.idempotencyKey, results[0].recordId]);
  assert.deepEqual(counts.rows[0], { decisions: 1, audits: 1 });
});

test("tenant isolation and transaction-local context do not leak pooled session", async () => {
  const bad = { ...base, tenantId: "tenant-other", idempotencyKey: "ts-e2e-other" };
  const receipt = await store.saveDecisionAndAuditAtomically(bad);
  assert.ok(receipt.auditId);
  const client = await runtime.connect();
  try {
    const rows = await client.query("SELECT count(*)::int AS count FROM assess_review_decisions");
    assert.equal(rows.rows[0].count, 0);
  } finally { client.release(); }
});
