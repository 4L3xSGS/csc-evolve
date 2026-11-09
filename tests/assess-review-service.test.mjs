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
const { submitAssessReview } = load("assess-review-service");
const decision = {
  objectiveId: "obj", idempotencyKey: "review-request-001", tenantId: "tenant-a", reviewerId: "reviewer-a",
  decision: "approved", rationale: "Evidence reviewed", evidenceRefs: ["ev-a"],
  recommendationFingerprint: "fingerprint",
};
const principal = { tenantId: "tenant-a", reviewerId: "reviewer-a", permissions: ["assess:review"] };
const evidence = { evidenceBelongsToTenant: async () => true };
const transaction = { saveDecisionAndAuditAtomically: async () => ({ recordId: "review-1", auditId: "audit-1" }) };
test("authorized review yields decision and audit receipts", async () => {
  assert.deepEqual(await submitAssessReview(decision, principal, evidence, transaction),
    { status: "recorded", recordId: "review-1", auditId: "audit-1" });
});
test("missing permission rejects without write", async () => {
  let writes = 0;
  const store = { saveDecisionAndAuditAtomically: async () => { writes++; return { recordId: "r", auditId: "a" }; } };
  const result = await submitAssessReview(decision, { ...principal, permissions: [] }, evidence, store);
  assert.equal(result.status, "rejected"); assert.equal(writes, 0);
});
test("cross tenant review rejects before evidence lookup", async () => {
  let lookups = 0;
  const store = { evidenceBelongsToTenant: async () => { lookups++; return true; } };
  assert.equal((await submitAssessReview({ ...decision, tenantId: "other" }, principal, store, transaction)).status, "rejected");
  assert.equal(lookups, 0);
});
test("unauthorized evidence rejects before transaction", async () => {
  let writes = 0;
  const store = { saveDecisionAndAuditAtomically: async () => { writes++; return { recordId: "r", auditId: "a" }; } };
  assert.equal((await submitAssessReview(decision, principal, { evidenceBelongsToTenant: async () => false }, store)).status, "rejected");
  assert.equal(writes, 0);
});
test("missing audit receipt rejects result", async () => {
  const result = await submitAssessReview(decision, principal, evidence, { saveDecisionAndAuditAtomically: async () => ({ recordId: "review-1", auditId: "" }) });
  assert.equal(result.status, "rejected");
});
test("failed transaction rejects without leaking exception", async () => {
  const result = await submitAssessReview(decision, principal, evidence, { saveDecisionAndAuditAtomically: async () => { throw Error("db error"); } });
  assert.equal(result.status, "rejected");
});
