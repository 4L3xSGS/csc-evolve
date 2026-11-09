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
const { handleAssessReviewPost } = load("assess-review-http");
const principal = { tenantId: "tenant-1", reviewerId: "actor-1", permissions: ["assess:review"] };
const payload = { objectiveId: "obj-1", idempotencyKey: "key-1", decision: "approved",
  rationale: "Reviewed", recommendationFingerprint: "sha", evidenceRefs: ["ev-1"] };
function makeRequest(body = payload, method = "POST") {
  return new Request("http://localhost/api/assess/reviews", {
    method, headers: { "content-type": "application/json", origin: "https://evolve.example" }, body: method === "POST" ? JSON.stringify(body) : undefined
  });
}
function dependencies() {
  const calls = { objectives: 0, evidence: 0, writes: 0 };
  return { calls, deps: {
    authenticate: async () => principal,
    allowedOrigins: ["https://evolve.example"],
    objectives: { objectiveBelongsToTenantAndReviewer: async () => { calls.objectives++; return true; } },
    evidence: { evidenceBelongsToObjective: async () => { calls.evidence++; return true; } },
    audit: { saveDecisionAndAuditAtomically: async () => { calls.writes++; return { recordId: "r1", auditId: "a1" }; } }
  } };
}
test("authenticated and authorized request records audited review", async () => {
  const { deps, calls } = dependencies();
  const response = await handleAssessReviewPost(makeRequest(), deps);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "recorded", recordId: "r1", auditId: "a1" });
  assert.deepEqual([calls.objectives, calls.evidence, calls.writes], [1, 1, 1]);
});
test("anonymous requests fail before database writes", async () => {
  const { deps, calls } = dependencies(); deps.authenticate = async () => null;
  assert.equal((await handleAssessReviewPost(makeRequest(), deps)).status, 401);
  assert.equal(calls.writes, 0);
});
test("client identity spoofing is rejected", async () => {
  const { deps, calls } = dependencies();
  assert.equal((await handleAssessReviewPost(makeRequest({ ...payload, tenantId: "tenant-other" }), deps)).status, 403);
  assert.equal((await handleAssessReviewPost(makeRequest({ ...payload, reviewerId: "other" }), deps)).status, 403);
  assert.equal(calls.writes, 0);
});
test("missing review permission rejects", async () => {
  const { deps, calls } = dependencies();
  deps.authenticate = async () => ({ ...principal, permissions: [] });
  assert.equal((await handleAssessReviewPost(makeRequest(), deps)).status, 403);
  assert.equal(calls.writes, 0);
});
test("objective authorization rejects before evidence lookup", async () => {
  const { deps, calls } = dependencies();
  deps.objectives.objectiveBelongsToTenantAndReviewer = async () => false;
  assert.equal((await handleAssessReviewPost(makeRequest(), deps)).status, 403);
  assert.equal(calls.evidence, 0); assert.equal(calls.writes, 0);
});
test("evidence outside objective rejects before persistence", async () => {
  const { deps, calls } = dependencies();
  deps.evidence.evidenceBelongsToObjective = async () => false;
  assert.equal((await handleAssessReviewPost(makeRequest(), deps)).status, 403);
  assert.equal(calls.writes, 0);
});
test("missing trusted adapters returns 503 without write", async () => {
  const { deps, calls } = dependencies();
  assert.equal((await handleAssessReviewPost(makeRequest(), { ...deps, objectives: null })).status, 503);
  assert.equal(calls.writes, 0);
});
test("invalid JSON is rejected", async () => {
  const { deps } = dependencies();
  const req = new Request("http://localhost/api/assess/reviews", { method: "POST",
    headers: { "content-type": "application/json", origin: "https://evolve.example" }, body: "{invalid" });
  assert.equal((await handleAssessReviewPost(req, deps)).status, 400);
});

test("missing Origin rejects before authentication or persistence", async () => {
  const { deps, calls } = dependencies();
  const req = new Request("https://evolve.example/api/assess/reviews", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload)
  });
  assert.equal((await handleAssessReviewPost(req, deps)).status, 403);
  assert.equal(calls.writes, 0);
});
test("foreign Origin and cross-site fetch metadata reject", async () => {
  const { deps, calls } = dependencies();
  const foreign = new Request("https://evolve.example/api/assess/reviews", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" },
    body: JSON.stringify(payload)
  });
  assert.equal((await handleAssessReviewPost(foreign, deps)).status, 403);
  const cross = new Request("https://evolve.example/api/assess/reviews", {
    method: "POST", headers: { "content-type": "application/json",
      origin: "https://evolve.example", "sec-fetch-site": "cross-site" }, body: JSON.stringify(payload)
  });
  assert.equal((await handleAssessReviewPost(cross, deps)).status, 403);
  assert.equal(calls.writes, 0);
});
