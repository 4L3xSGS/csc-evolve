import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
const require = createRequire(import.meta.url);
const source = readFileSync(new URL("../src/lib/assess-evidence.ts", import.meta.url), "utf8");
const js = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } }).outputText;
const loadedModule = { exports: {} };
new Function("module", "exports", "require", js)(loadedModule, loadedModule.exports, require);
const { evaluateEvidenceQuality } = loadedModule.exports;
const valid = { id:"e1",tenantId:"t1",assessmentId:"a1",kind:"metric",source:"interview-1",capturedAt:"2026-10-22T12:00:00Z",review:"accepted",reviewerId:"reviewer",reviewedAt:"2026-10-22T13:00:00Z",metric:{value:0.86,unit:"ratio",period:"2026-09",scope:"clients A+B"} };
test("accepted scoped evidence passes minimum structural gate", () => {
  assert.deepEqual(evaluateEvidenceQuality([valid],"t1","a1"),{ready:true,blockers:[],acceptedCount:1,totalCount:1});
});
test("missing and mixed-tenant evidence fail closed", () => {
  assert.ok(evaluateEvidenceQuality([],"t1","a1").blockers.includes("no-evidence"));
  assert.ok(evaluateEvidenceQuality([{...valid,tenantId:"other"}],"t1","a1").blockers.includes("cross-scope-evidence"));
  assert.throws(()=>evaluateEvidenceQuality([valid],"","a1"));
});
test("pending and missing human review block acceptance", () => {
  assert.ok(evaluateEvidenceQuality([{...valid,review:"pending"}],"t1","a1").blockers.includes("pending-review"));
  assert.ok(evaluateEvidenceQuality([{...valid,reviewerId:undefined}],"t1","a1").blockers.includes("missing-human-review"));
});
test("duplicate IDs, missing provenance and incomplete metrics are blocked", () => {
  const out=evaluateEvidenceQuality([valid,{...valid,source:"",metric:{...valid.metric,period:""}}],"t1","a1");
  assert.ok(out.blockers.includes("duplicate-or-missing-id"));
  assert.ok(out.blockers.includes("missing-provenance"));
  assert.ok(out.blockers.includes("incomplete-metric-definition"));
});
