import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const profiles = readFileSync(new URL("../src/lib/evolve-ai/agent-profiles.ts", import.meta.url), "utf8");
const planning = readFileSync(new URL("../src/lib/evolve-ai/planning.ts", import.meta.url), "utf8");
const evaluation = readFileSync(new URL("../src/lib/evolve-ai/evaluation.ts", import.meta.url), "utf8");
test("only Execute and Optimize profiles exist", () => {
  assert.match(profiles, /execute\.execution/);
  assert.match(profiles, /optimize\.opportunity/);
  assert.doesNotMatch(profiles, /assess\./);
});
test("plans are bounded and human-reviewable", () => {
  assert.match(planning, /profile\.maxPlanSteps/);
  assert.match(planning, /Human review required/);
  assert.match(planning, /executed: false/);
});
test("evaluation does not claim verified grounding", () => {
  assert.match(evaluation, /grounded: false/);
  assert.match(evaluation, /unknown_evidence_reference/);
});
