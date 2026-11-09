import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/agent-orchestration.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const testModule = { exports: {} };
new Function("module", "exports", js)(testModule, testModule.exports);
const { routeAgentWork } = testModule.exports;
const base = { objectiveId: "obj-1", tenantId: "tenant-a", objective: "Reduce SLA gap", phase: "assess", evidenceRefs: ["ev-1"], approvedByHuman: false };

test("assess includes methods and governance", () => {
  const result = routeAgentWork(base);
  assert.equal(result.status, "ready_for_human_review");
  assert.deepEqual(result.agents, ["diagnostic-evidence", "method-intelligence", "governance-audit"]);
  assert.equal(result.requiresHumanApproval, true);
});
test("each phase uses one specialist and governance", () => {
  for (const [phase, specialist] of [["execute", "intervention-design"], ["monitor", "performance-monitor"], ["optimize", "optimization-learning"]]) {
    assert.deepEqual(routeAgentWork({ ...base, phase }).agents, [specialist, "governance-audit"]);
  }
});
test("missing tenant fails closed", () => assert.equal(routeAgentWork({ ...base, tenantId: "" }).status, "request_information"));
test("unknown phase fails closed", () => assert.deepEqual(routeAgentWork({ ...base, phase: "__proto__" }).agents, []));
test("invalid evidence reference fails closed", () => assert.equal(routeAgentWork({ ...base, evidenceRefs: [""] }).status, "request_information"));
test("prior human approval never removes approval gate", () => assert.equal(routeAgentWork({ ...base, approvedByHuman: true }).requiresHumanApproval, true));
