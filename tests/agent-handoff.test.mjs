import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/agent-handoff.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const testModule = { exports: {} };
new Function("module", "exports", js)(testModule, testModule.exports);
const { validateAgentHandoff } = testModule.exports;
const base = {
  objectiveId: "obj-1", tenantId: "tenant-a", phase: "assess",
  from: "diagnostic-evidence", to: "method-intelligence",
  status: "awaiting_human_review", evidenceRefs: ["evidence-1"],
  rationale: "Evidence supports further assessment", approvedByHuman: false,
};

test("valid handoff still requires human approval", () => {
  assert.deepEqual(validateAgentHandoff(base, "tenant-a"), { valid: true, requiresHumanApproval: true });
});
test("cross-tenant handoff is rejected", () => {
  assert.equal(validateAgentHandoff(base, "tenant-b").valid, false);
});
test("human review without evidence is rejected", () => {
  assert.equal(validateAgentHandoff({ ...base, evidenceRefs: [] }, "tenant-a").valid, false);
});
test("unknown or self-directed agent is rejected", () => {
  assert.equal(validateAgentHandoff({ ...base, to: "other" }, "tenant-a").valid, false);
  assert.equal(validateAgentHandoff({ ...base, to: base.from }, "tenant-a").valid, false);
});
test("missing evidence array fails closed without throwing", () => {
  assert.equal(validateAgentHandoff({ ...base, evidenceRefs: undefined }, "tenant-a").valid, false);
});
