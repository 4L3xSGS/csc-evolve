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
const evidence = { evidenceBelongsToObjective: async () => true };
const objectives = { objectiveBelongsToTenantAndReviewer: async () => true };
const transaction = { saveDecisionAndAuditAtomically: async () => ({ recordId: "review-1", auditId: "audit-1" }) };
test("authorized review yields decision and audit receipts", async () => {
  assert.deepEqual(await submitAssessReview(decision, principal, evidence, transaction, objectives),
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
  const store = { evidenceBelongsToObjective: async () => { lookups++; return true; } };
  assert.equal((await submitAssessReview({ ...decision, tenantId: "other" }, principal, store, transaction, objectives)).status, "rejected");
  assert.equal(lookups, 0);
});
test("unauthorized evidence rejects before transaction", async () => {
  let writes = 0;
  const store = { saveDecisionAndAuditAtomically: async () => { writes++; return { recordId: "r", auditId: "a" }; } };
  assert.equal((await submitAssessReview(decision, principal, { evidenceBelongsToObjective: async () => false }, store, objectives)).status, "rejected");
  assert.equal(writes, 0);
});
test("missing audit receipt rejects result", async () => {
  const result = await submitAssessReview(decision, principal, evidence, { saveDecisionAndAuditAtomically: async () => ({ recordId: "review-1", auditId: "" }) }, objectives);
  assert.equal(result.status, "rejected");
});
test("failed transaction rejects without leaking exception", async () => {
  const result = await submitAssessReview(decision, principal, evidence, { saveDecisionAndAuditAtomically: async () => { throw Error("db error"); } }, objectives);
  assert.equal(result.status, "rejected");
});

test("objective outside reviewer scope rejects without evidence lookup or write", async () => {
  let evidenceChecks = 0, writes = 0;
  const result = await submitAssessReview(decision, principal,
    { evidenceBelongsToObjective: async () => { evidenceChecks++; return true; } },
    { saveDecisionAndAuditAtomically: async () => { writes++; return { recordId: "r", auditId: "a" }; } },
    { objectiveBelongsToTenantAndReviewer: async () => false });
  assert.equal(result.status, "rejected");
  assert.equal(evidenceChecks, 0);
  assert.equal(writes, 0);
});
test("missing objective authorization provider fails closed", async () => {
  assert.equal((await submitAssessReview(decision, principal, evidence, transaction)).status, "rejected");
});
