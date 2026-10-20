import { E2E_FLOWS } from "./enterprise-e2e.ts";
import { EVOLVE_CHAIN_KNOWLEDGE } from "./enterprise-chains.ts";
export type ChainE2ERelation = Readonly<{chainId:(typeof EVOLVE_CHAIN_KNOWLEDGE.chains)[number]["id"];flowId:(typeof E2E_FLOWS)[number]["id"];kind:"core"|"supports"}>;
/** Reference associations; many-to-many, not ownership or runtime execution. */
export const CHAIN_E2E_RELATIONS:readonly ChainE2ERelation[] = [
  {
    "chainId": "VALUE",
    "flowId": "E2E-01",
    "kind": "supports"
  },
  {
    "chainId": "VALUE",
    "flowId": "E2E-04",
    "kind": "supports"
  },
  {
    "chainId": "VALUE",
    "flowId": "E2E-06",
    "kind": "supports"
  },
  {
    "chainId": "VALUE",
    "flowId": "E2E-08",
    "kind": "supports"
  },
  {
    "chainId": "VALUE",
    "flowId": "E2E-03",
    "kind": "supports"
  },
  {
    "chainId": "SUPPLY",
    "flowId": "E2E-02",
    "kind": "core"
  },
  {
    "chainId": "SUPPLY",
    "flowId": "E2E-04",
    "kind": "core"
  },
  {
    "chainId": "SUPPLY",
    "flowId": "E2E-05",
    "kind": "core"
  },
  {
    "chainId": "SUPPLY",
    "flowId": "E2E-01",
    "kind": "supports"
  },
  {
    "chainId": "LOGISTICS",
    "flowId": "E2E-05",
    "kind": "core"
  },
  {
    "chainId": "LOGISTICS",
    "flowId": "E2E-01",
    "kind": "supports"
  },
  {
    "chainId": "LOGISTICS",
    "flowId": "E2E-02",
    "kind": "supports"
  },
  {
    "chainId": "DEMAND",
    "flowId": "E2E-01",
    "kind": "core"
  },
  {
    "chainId": "DEMAND",
    "flowId": "E2E-05",
    "kind": "supports"
  },
  {
    "chainId": "DEMAND",
    "flowId": "E2E-08",
    "kind": "supports"
  },
  {
    "chainId": "SECTOR",
    "flowId": "E2E-02",
    "kind": "supports"
  },
  {
    "chainId": "SECTOR",
    "flowId": "E2E-04",
    "kind": "supports"
  },
  {
    "chainId": "SECTOR",
    "flowId": "E2E-11",
    "kind": "core"
  }
];
export function flowsForChain(chainId:ChainE2ERelation["chainId"]){return CHAIN_E2E_RELATIONS.filter(r=>r.chainId===chainId).map(r=>({...r,flow:E2E_FLOWS.find(f=>f.id===r.flowId)!}));}
export function chainsForFlow(flowId:string){return CHAIN_E2E_RELATIONS.filter(r=>r.flowId===flowId).map(r=>({...r,chain:EVOLVE_CHAIN_KNOWLEDGE.chains.find(c=>c.id===r.chainId)!}));}
