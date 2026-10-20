import assert from "node:assert/strict";
import {test} from "node:test";
import {CHAIN_E2E_RELATIONS,flowsForChain,chainsForFlow} from "../src/lib/enterprise-chain-relations.ts";
import {E2E_FLOWS} from "../src/lib/enterprise-e2e.ts";
import {EVOLVE_CHAIN_KNOWLEDGE} from "../src/lib/enterprise-chains.ts";
test("all chain and E2E references resolve",()=>{const chains=new Set(EVOLVE_CHAIN_KNOWLEDGE.chains.map(c=>c.id));const flows=new Set(E2E_FLOWS.map(f=>f.id));for(const r of CHAIN_E2E_RELATIONS){assert.ok(chains.has(r.chainId));assert.ok(flows.has(r.flowId));}});
test("reference relations are unique and every chain participates",()=>{assert.equal(new Set(CHAIN_E2E_RELATIONS.map(r=>r.chainId+":"+r.flowId)).size,CHAIN_E2E_RELATIONS.length);for(const c of EVOLVE_CHAIN_KNOWLEDGE.chains)assert.ok(flowsForChain(c.id).length);});
test("bidirectional navigation agrees",()=>{for(const r of CHAIN_E2E_RELATIONS){assert.ok(flowsForChain(r.chainId).some(x=>x.flowId===r.flowId));assert.ok(chainsForFlow(r.flowId).some(x=>x.chainId===r.chainId));}});
