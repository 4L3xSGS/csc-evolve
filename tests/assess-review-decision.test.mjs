import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/assess-review-decision.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function("module", "exports", js)(mod, mod.exports);
const { validateAssessReviewDecision } = mod.exports;
const base = {
  objectiveId: "obj-1", idempotencyKey: "review-request-001", tenantId: "tenant-a", reviewerId: "reviewer-1",
  decision: "approved", rationale: "Evidence reviewed", evidenceRefs: ["evidence-1"],
  recommendationFingerprint: "fingerprint-1",
};
const check = (input) => validateAssessReviewDecision(input, "tenant-a", "reviewer-1");
test("valid decision still requires persistence", () => assert.deepEqual(check(base), { valid: true, requiresPersistence: true }));
test("cross-tenant decision fails closed", () => assert.equal(check({ ...base, tenantId: "tenant-b" }).valid, false));
test("spoofed reviewer is rejected", () => assert.equal(check({ ...base, reviewerId: "other" }).valid, false));
test("decision without evidence is rejected", () => assert.equal(check({ ...base, evidenceRefs: [] }).valid, false));
test("decision without rationale is rejected", () => assert.equal(check({ ...base, rationale: " " }).valid, false));
test("missing fingerprint is rejected", () => assert.equal(check({ ...base, recommendationFingerprint: "" }).valid, false));
test("unsupported decision is rejected", () => assert.equal(check({ ...base, decision: "pending" }).valid, false));

test("missing idempotency key is rejected", () => assert.equal(check({ ...base, idempotencyKey: "" }).valid, false));
