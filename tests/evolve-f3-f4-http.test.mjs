import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../src/lib/evolve-f3-f4-http.ts",import.meta.url),"utf8");
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const mod={exports:{}};
new Function("require","module","exports",js)(()=>({}),mod,mod.exports);
const {handleEvolveF3F4Post}=mod.exports;
const principal={tenantId:"t1",objectiveId:"o1",actorId:"a1",auth0Subject:"auth0|a1"};
const origin="https://evolve.example";
let writes=0;
const deps={allowedOrigins:[origin],authenticate:async()=>principal,
 createAssessCase:async()=>{writes++;return "c1";},
 createExecuteAction:async()=>{writes++;return "a1";}};
const req=(body,headers={})=>new Request(origin+"/api/evolve/lifecycle",{method:"POST",headers:{"origin":origin,"content-type":"application/json",...headers},body:JSON.stringify(body)});
test("F3 HTTP creates case only through authenticated boundary",async()=>{
 const r=await handleEvolveF3F4Post(req({operation:"assess.create",id:"c1",title:"Diagnostic"}),deps);
 assert.equal(r.status,201);
});
test("F3/F4 HTTP rejects missing or cross-site Origin before writes",async()=>{
 const before=writes;
 assert.equal((await handleEvolveF3F4Post(req({operation:"assess.create",id:"c2",title:"X"},{"origin":"https://evil.example"}),deps)).status,403);
 assert.equal((await handleEvolveF3F4Post(req({operation:"assess.create",id:"c2",title:"X"},{"sec-fetch-site":"cross-site"}),deps)).status,403);
 assert.equal(writes,before);
});
test("F3/F4 HTTP rejects forged tenant and actor",async()=>{
 const before=writes;
 assert.equal((await handleEvolveF3F4Post(req({operation:"execute.create",id:"a1",caseId:"c1",description:"Do",ownerId:"a1",tenantId:"t2"}),deps)).status,403);
 assert.equal(writes,before);
});
test("F3/F4 HTTP rejects missing session and invalid payload",async()=>{
 const before=writes;
 assert.equal((await handleEvolveF3F4Post(req({operation:"assess.create",id:"c1",title:"X"}),{...deps,authenticate:async()=>null})).status,401);
 assert.equal((await handleEvolveF3F4Post(req({operation:"assess.create",id:"c1"}),deps)).status,400);
 assert.equal(writes,before);
});
