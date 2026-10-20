import assert from "node:assert/strict";
import {test} from "node:test";
import {EVOLVE_CHAIN_KNOWLEDGE,SMARTPHONE_SALE_SCENARIO} from "../src/lib/enterprise-chains.ts";
test("five distinct chain perspectives and three transverse processes",()=>{assert.equal(EVOLVE_CHAIN_KNOWLEDGE.chains.length,5);assert.equal(new Set(EVOLVE_CHAIN_KNOWLEDGE.chains.map(c=>c.id)).size,5);assert.equal(EVOLVE_CHAIN_KNOWLEDGE.crossCutting.length,3);});
test("each chain has named groups and processes",()=>{for(const chain of EVOLVE_CHAIN_KNOWLEDGE.chains){assert.ok(chain.groups.length);for(const group of chain.groups){assert.ok(group.name);assert.ok(group.processes.length);}}});
test("transverse chain references resolve",()=>{const ids=new Set(EVOLVE_CHAIN_KNOWLEDGE.chains.map(c=>c.id));for(const p of EVOLVE_CHAIN_KNOWLEDGE.crossCutting){assert.ok(p.chainIds.length>1);for(const id of p.chainIds)assert.ok(ids.has(id));}});
test("smartphone example covers demand, order, logistics and post-sale",()=>{assert.equal(SMARTPHONE_SALE_SCENARIO.length,4);const events=SMARTPHONE_SALE_SCENARIO.flatMap(s=>s.events).join(" ");for(const term of ["DEMAND","SUPPLY","LOGISTICS","VALUE","SOP","MASTER_DATA","SCRM"])assert.ok(events.includes(term));});
