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
const { prepareAssessDiagnostic } = load("assess-agent-flow");
const base = {
  objectiveId: "nextdrop-sla", tenantId: "tenant-a", authenticatedTenantId: "tenant-a",
  objective: "Investigate SLA gap", evidenceRefs: ["ev-1"],
  method: { goal: "causal", complexity: "high", context: { evidenceQuality: "high" } },
};

test("ASSESS prepares traceable method handoff for human review", () => {
  const r = prepareAssessDiagnostic(base);
  assert.equal(r.status, "awaiting_human_review");
  assert.deepEqual(r.recommendation.selectedMethods, ["ishikawa", "five-whys"]);
  assert.equal(r.handoff.to, "method-intelligence");
  assert.equal(r.requiresHumanApproval, true);
});
test("missing evidence never advances to human review", () => {
  const r = prepareAssessDiagnostic({ ...base, evidenceRefs: [] });
  assert.equal(r.status, "needs_evidence");
  assert.equal(r.handoff.status, "needs_evidence");
});
test("low quality evidence requests more information", () => {
  const r = prepareAssessDiagnostic({ ...base, method: { goal: "causal", context: { evidenceQuality: "low" } } });
  assert.equal(r.status, "needs_evidence");
});
test("cross tenant access is blocked before selection", () => {
  const r = prepareAssessDiagnostic({ ...base, authenticatedTenantId: "tenant-b" });
  assert.equal(r.status, "blocked");
  assert.equal(r.recommendation, null);
});
test("invalid method catalog input fails closed", () => {
  const r = prepareAssessDiagnostic({ ...base, method: { goal: "causal", mandatoryMethods: ["unknown"] } });
  assert.equal(r.status, "blocked");
});
test("simple action may require no formal method", () => {
  const r = prepareAssessDiagnostic({ ...base, method: { goal: "simple-action" } });
  assert.equal(r.status, "awaiting_human_review");
  assert.equal(r.recommendation.decision, "no_formal_method");
});
