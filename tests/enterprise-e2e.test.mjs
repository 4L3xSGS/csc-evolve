import assert from "node:assert/strict";
import { test } from "node:test";
import { E2E_FLOWS, E2E_DOMAINS, validateProcessNode } from "../src/lib/enterprise-e2e.ts";

test("catalog contains 12 unique sequential reference flows", () => {
  assert.equal(E2E_FLOWS.length, 12);
  assert.deepEqual(E2E_FLOWS.map(f => f.id), Array.from({length:12}, (_,i)=>`E2E-${String(i+1).padStart(2,"0")}`));
  assert.equal(new Set(E2E_FLOWS.map(f=>f.id)).size, 12);
  for (const f of E2E_FLOWS) {
    assert.equal(f.status, "reference");
    assert.ok(E2E_DOMAINS.includes(f.domain));
    assert.ok(f.name && f.startEvent && f.endOutcome);
  }
});
const base = { id:"proc-1",tenantId:"tenant-a",flowId:"E2E-01",parentId:null,level:"process",name:"Pedido",ownerId:null,lifecycle:"draft",version:1,createdAt:"2026-10-20",updatedAt:"2026-10-20" };
test("valid independent node",()=>assert.deepEqual(validateProcessNode(base),[]));
test("reject unknown flow, self-reference and invalid version",()=>{
  assert.ok(validateProcessNode({...base,flowId:"E2E-99"}).includes("unknown flow"));
  assert.ok(validateProcessNode({...base,parentId:base.id}).includes("self parent"));
  assert.ok(validateProcessNode({...base,version:0}).includes("invalid version"));
});
test("reject unresolved or cross-tenant parent",()=>{
  assert.ok(validateProcessNode({...base,parentId:"parent"}).includes("parent not provided"));
  const parent={...base,id:"parent",level:"value-stream"};
  assert.ok(validateProcessNode({...base,parentId:"parent",tenantId:"tenant-b"},parent).includes("invalid parent scope"));
});
test("reject skipped hierarchy levels",()=>{
  const parent={...base,id:"parent",level:"macrocycle"};
  assert.ok(validateProcessNode({...base,parentId:"parent"},parent).includes("invalid hierarchy"));
});
test("reject missing timestamps",()=>assert.ok(validateProcessNode({...base,createdAt:""}).includes("missing timestamps")));
