import test from "node:test";
import assert from "node:assert/strict";
import {checkConfiguration,runPreflight} from "../tools/prisma-staging/preflight.mjs";
const origin="https://ev-stage.example.net";
const testEnv={
 EVOLVE_STAGING_PREFLIGHT:"true",APP_BASE_URL:origin,ASSESS_REVIEW_ALLOWED_ORIGIN:origin,EVOLVE_STAGING_EXPECTED_ORIGIN:origin,
 AUTH0_DOMAIN:"ev-example.auth0.com",AUTH0_CLIENT_ID:"test-id",AUTH0_CLIENT_SECRET:"redacted-fake",AUTH0_SECRET:"a".repeat(64),
 ASSESS_REVIEW_DATABASE_URL:"postgresql://app:secret@pg-stage.example.net/ev_test?sslmode=verify-full",
 EVOLVE_STAGING_EXPECTED_PG_HOST:"pg-stage.example.net",EVOLVE_STAGING_EXPECTED_DATABASE:"ev_test",EVOLVE_PRISMA_RADAR_PILOT_ENABLED:"true",
};
test("preflight recusa produção, host fora do escopo, bypass de TLS e flags de mock antes da rede",async()=>{
 for(const altered of [{VERCEL_ENV:"production"},{EVOLVE_CI_AUTH0_MOCK:"true"},{APP_BASE_URL:"https://csc-evolve.vercel.app"},
   {ASSESS_REVIEW_DATABASE_URL:testEnv.ASSESS_REVIEW_DATABASE_URL.replace("verify-full","disable")},
   {ASSESS_REVIEW_DATABASE_URL:testEnv.ASSESS_REVIEW_DATABASE_URL+"&host=unknown.example.net"}]){
  assert.equal((await runPreflight({...testEnv,...altered},{fetchDiscovery:()=>assert.fail(),makePool:()=>assert.fail()})).status,"blocked");
 }
 assert.ok(checkConfiguration(testEnv).ok);
 assert.ok(checkConfiguration({...testEnv,AUTH0_CLIENT_SECRET:" "}).missing.includes("AUTH0_CLIENT_SECRET"));
});
const discovery=async()=>{
 const issuer="https://"+testEnv.AUTH0_DOMAIN+"/";
 return {ok:true,json:async()=>({issuer,authorization_endpoint:issuer+"authorize",token_endpoint:issuer+"oauth/token"})};
};
test("metadados do emissor não confirmam sessão nem uso de tenant", async()=>{
 const r=await runPreflight(testEnv,{fetchDiscovery:async()=>({ok:true,json:async()=>({issuer:"https://bad.example.net/"})}),makePool:()=>assert.fail()});
 assert.deepEqual(r.reasons,["auth0_issuer_not_verified"]);
});
test("banco é verificado em transação read-only; papel de runtime privilegiado bloqueia",async()=>{
 const seen=[];
 const makePool=({ssl})=>{assert.equal(ssl.rejectUnauthorized,true);return {
  connect:async()=>({query:async(sql)=>{seen.push(sql);return {rows:[{db:"ev_test",unsafe:true,read_only:true}]};},release(){}}),end:async()=>{}
 };};
 const result=await runPreflight(testEnv,{fetchDiscovery:discovery,makePool});
 assert.equal(result.status,"blocked");
 assert.equal(seen[0],"BEGIN READ ONLY");
 assert.equal(seen.at(-1),"ROLLBACK");
});
test("schema deve cobrir as tabelas protegidas; passar preflight nunca equivale ao aceite",async()=>{
 const makePool=(skip)=>()=>({connect:async()=>({release(){},query:async(sql,[names]=[])=>{
   if(sql.includes("FROM pg_roles"))return {rows:[{db:"ev_test",unsafe:false,read_only:true}]};
   if(names)return {rows:names.filter(n=>n!==skip).map(name=>({name,forced:true,can_own:false,readable:true,insertable:true,mutable:false}))};
   return {rows:[]};
 }}),end:async()=>{}});
 const missing=await runPreflight(testEnv,{fetchDiscovery:discovery,makePool:makePool("prisma_radar_assessments")});
 assert.deepEqual(missing.tables,["prisma_radar_assessments"]);
 const ready=await runPreflight(testEnv,{fetchDiscovery:discovery,makePool:makePool(null)});
 assert.equal(ready.status,"provider_preflight_ok");
 assert.ok(ready.requires.includes("cross_org_isolation"));
});
