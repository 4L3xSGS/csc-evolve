import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const source = readFileSync(new URL("../src/lib/" + file + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function("require", "module", "exports", js)((path) => {
    if (!path.startsWith("./")) throw Error("Unexpected import");
    return load(path.slice(2));
  }, mod, mod.exports);
  return mod.exports;
}
const { transitionRecord, metricDeviation } = load("evolve-lifecycle");
const { assessCase, executeAction } = load("evolve-f3-f5-services");
const scope = { tenantId: "tenant-a", objectiveId: "nextdrop", actorId: "reviewer" };
const record = { ...scope, id: "action-1", phase: "execute", status: "awaiting_approval", version: 1, evidenceRefs: ["ev1"] };
test("F4 rejects cross-tenant and cross-objective transition", () => {
  assert.equal(transitionRecord(record, "approved", { ...scope, tenantId: "tenant-b" }, true).allowed, false);
  assert.equal(transitionRecord(record, "approved", { ...scope, objectiveId: "other" }, true).allowed, false);
});
test("F4 requires human approval and rejects invalid transitions", () => {
  assert.equal(transitionRecord(record, "approved", scope, false).allowed, false);
  assert.equal(executeAction({ record, next: "approved", authenticated: scope, approvedByHuman: true }).allowed, true);
  assert.equal(transitionRecord(record, "completed", scope, true).allowed, false);
});
test("F5 rejects cross-scope measurements and computes target", () => {
  const metric = { ...scope, id: "sla", unit: "%", baseline: 86, target: 95, direction: "increase" };
  const observation = { ...scope, metricId: "sla", value: 96, measuredAt: "2026-11-09", sourceRef: "source" };
  assert.deepEqual(metricDeviation(metric, observation), { delta: 1, targetMet: true });
  assert.equal(metricDeviation(metric, { ...observation, tenantId: "tenant-b" }), null);
});
test("F3 blocks unauthorized scope before recommendation", () => {
  const diagnostic = { objectiveId: "nextdrop", tenantId: "tenant-a", authenticatedTenantId: "tenant-a",
    objective: "Investigate SLA", evidenceRefs: ["ev1"], method: { goal: "causal", complexity: "high", context: { evidenceQuality: "high" } } };
  assert.equal(assessCase({ scope, authenticated: { ...scope, actorId: "other" }, diagnostic }).status, "blocked");
  assert.equal(assessCase({ scope, authenticated: scope, diagnostic }).status, "awaiting_human_review");
});

const { proposeOptimization } = load("evolve-f5-f6-services");
test("F6 requires evidence and human review before optimization", () => {
 const metric = { ...scope, id: "sla", unit: "%", baseline: 86, target: 95, direction: "increase" };
 const observation = { ...scope, metricId: "sla", value: 90, measuredAt: "2026-11-09", sourceRef: "ev-sla" };
 const base = { scope, metric, observation, rationale: "SLA below target", evidenceRefs: ["ev-sla"] };
 assert.deepEqual(proposeOptimization(base), { status: "awaiting_human_review", targetMet: false, delta: -5, requiresHumanApproval: true });
 assert.equal(proposeOptimization({ ...base, evidenceRefs: [] }).status, "needs_evidence");
 assert.equal(proposeOptimization({ ...base, observation: { ...observation, tenantId: "other" } }).status, "blocked");
});
