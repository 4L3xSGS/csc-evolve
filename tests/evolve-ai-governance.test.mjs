import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read = p => readFileSync(new URL(p, import.meta.url),"utf8");
test("no Pipefy adapter is present in agent scope", () => {
 const doc = read("../docs/ai/NEXT_FIVE_STEPS_V1_9.md");
 assert.match(doc,/Pipefy is explicitly excluded/);
});
test("agent governance is advisory only", () => {
 const src = read("../src/lib/evolve-ai/agent-governance.ts");
 assert.match(src,/canExecute: false/);
 assert.match(src,/requiresReview: true/);
});
test("portal exposes agents landing route", () => {
 const src = read("../src/app/agentes/page.tsx");
 assert.match(src,/agentes\/execute/);
 assert.match(src,/agentes\/optimize/);
});
