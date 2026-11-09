import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name).exports;
  const source = readFileSync(new URL("../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} }; cache.set(name, mod);
  new Function("require", "module", "exports", js)(path => load(path.replace("./", "")), mod, mod.exports);
  return mod.exports;
}
const { createPgAssessReviewAuditStore } = load("assess-review-postgres");
const input = { objectiveId: "objective-1", idempotencyKey: "review-request-001", tenantId: "tenant-1", reviewerId: "reviewer-1", decision: "approved", rationale: "Reviewed", recommendationFingerprint: "sha", evidenceRefs: ["ev-1"] };

test("decision and audit execute in same transaction with bound parameters", async () => {
  const queries = [];
  const runner = { transaction: async (tenantId, actorId, fn) => { assert.equal(tenantId, "tenant-1"); assert.equal(actorId, "reviewer-1"); return fn({ query: async (sql, values) => {
    queries.push({ sql, values });
    return { rows: [{ id: queries.length === 1 ? "review-1" : "audit-1" }] };
  } }); } };
  const result = await createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input);
  assert.deepEqual(result, { recordId: "review-1", auditId: "audit-1" });
  assert.equal(queries.length, 2);
  assert.match(queries[0].sql, /\$1/);
  assert.equal(queries[0].values[0], "tenant-1");
  assert.equal(queries[1].values[1], "review-1");
  assert.equal(queries[0].values[7], "review-request-001");
});
test("missing audit receipt aborts transaction callback", async () => {
  const runner = { transaction: async (_tenantId, _actorId, fn) => fn({ query: async sql => ({ rows: [{ id: sql.includes("assess_review_audit") ? "" : "review-1" }] }) }) };
  await assert.rejects(() => createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input), /Audit insert/);
});
test("missing transaction runner rejects", async () => {
  await assert.rejects(() => createPgAssessReviewAuditStore(null).saveDecisionAndAuditAtomically(input), /runner unavailable/);
});

test("identical replay returns original decision and audit without new audit", async () => {
  const queries = [];
  const runner = { transaction: async (_tenant, _actor, fn) => fn({ query: async (sql, values) => {
    queries.push({ sql, values });
    if (sql.includes("INSERT INTO assess_review_decisions")) return { rows: [] };
    if (sql.includes("SELECT d.id::text")) return { rows: [{
      id: "review-original", audit_id: "audit-original", objective_id: input.objectiveId,
      reviewer_id: input.reviewerId, decision: input.decision, rationale: input.rationale,
      recommendation_fingerprint: input.recommendationFingerprint, evidence_refs: input.evidenceRefs,
    }] };
    throw Error("Replay must not write another audit");
  } }) };
  assert.deepEqual(await createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input),
    { recordId: "review-original", auditId: "audit-original" });
  assert.equal(queries.length, 2);
  assert.match(queries[0].sql, /ON CONFLICT/);
  assert.equal(queries[1].values[2], input.reviewerId);
});
test("replay with altered payload fails closed", async () => {
  const runner = { transaction: async (_tenant, _actor, fn) => fn({ query: async sql => {
    if (sql.includes("INSERT INTO assess_review_decisions")) return { rows: [] };
    return { rows: [{ id: "original", audit_id: "audit", objective_id: input.objectiveId,
      reviewer_id: input.reviewerId, decision: "rejected", rationale: input.rationale,
      recommendation_fingerprint: input.recommendationFingerprint, evidence_refs: input.evidenceRefs }] };
  } }) };
  await assert.rejects(() => createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input), /payload differs/);
});
test("replay without audit receipt fails closed", async () => {
  const runner = { transaction: async (_tenant, _actor, fn) => fn({ query: async sql => {
    if (sql.includes("INSERT INTO assess_review_decisions")) return { rows: [] };
    return { rows: [{ id: "original", audit_id: null, objective_id: input.objectiveId,
      reviewer_id: input.reviewerId, decision: input.decision, rationale: input.rationale,
      recommendation_fingerprint: input.recommendationFingerprint, evidence_refs: input.evidenceRefs }] };
  } }) };
  await assert.rejects(() => createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input), /audit receipt unavailable/);
});
test("replay from a different reviewer has no visible receipt", async () => {
  const runner = { transaction: async (_tenant, _actor, fn) => fn({ query: async sql =>
    ({ rows: sql.includes("INSERT INTO assess_review_decisions") ? [] : [] }) }) };
  await assert.rejects(() => createPgAssessReviewAuditStore(runner).saveDecisionAndAuditAtomically(input), /original receipt unavailable/);
});
