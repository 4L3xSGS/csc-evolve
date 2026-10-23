import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source=readFileSync(new URL("../src/lib/assess-execute-handoff.ts",import.meta.url),"utf8");
const doc=readFileSync(new URL("../docs/reference-cases/nextdrop-execute.md",import.meta.url),"utf8");
test("handoff contains six initiatives and explicit human approval",()=>{
  assert.equal((source.match(/executionStatus:"reference-proposal"/g)||[]).length,6);
  assert.equal((source.match(/approval:"proposed"/g)||[]).length,6);
  assert.equal((source.match(/spendingAuthorized:false/g)||[]).length,6);
  assert.match(source,/initiative.approval==="approved"/);
  assert.match(source,/canSpend\(_initiative: ExecuteInitiative\): false/);
});
test("agents advise rather than autonomously dispatch or procure",()=>{
  for(const role of ["orchestrator","process","logistics","data","risk","benefits","change"]) assert.ok(source.includes(role));
  assert.match(doc,/não executam ações externas sem autorização/i);
  assert.match(doc,/sem contratação/i);
});
test("handoff respects pilot and uncertainty",()=>{
  assert.match(source,/NEXTDROP_TARGET_GAP_AVERAGE/);
  assert.match(source,/dayEnd:45/);
  assert.match(source,/dayEnd:90/);
  assert.match(doc,/escopo de 1.200 pacotes\/hora/i);
});
