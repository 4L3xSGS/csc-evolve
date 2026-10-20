import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import ts from "typescript";
import vm from "node:vm";
/** Runtime tests without external DB: transpile isolated TypeScript and inject mocks. */
function loadModule(file,imports={}){
 const source=readFileSync(new URL("../src/lib/library/"+file,import.meta.url),"utf8");
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};
 vm.runInNewContext(compiled,{module,exports:module.exports,require:(name)=>{if(!(name in imports))throw new Error("Unmocked import "+name);return imports[name];},Buffer,URL,Date,Error,Number,Promise},{filename:file});
 return module.exports;
}
test("tenant SQL pool commits and sets transaction-local tenant",async()=>{
 const queries=[];let released=0;
 const {TenantSqlPool}=loadModule("tenant-sql-pool.ts");
 const pool=new TenantSqlPool({connect:async()=>({query:async(sql,args)=>{queries.push([sql,args]);return {rows:[]};},release:()=>released++})},async()=>true);
 const result=await pool.withTenantTransaction("tenant-a","actor-a",async()=>42);
 assert.equal(result,42);assert.equal(released,1);
 assert.deepEqual(queries.map(q=>q[0]),["BEGIN","SELECT set_config('app.tenant_id',$1,true)","SELECT set_config('app.actor_id',$1,true)","COMMIT"]);
 assert.equal(queries[1][1][0],"tenant-a");
});
test("tenant SQL pool rolls back on failure and releases",async()=>{
 const queries=[];let released=0;
 const {TenantSqlPool}=loadModule("tenant-sql-pool.ts");
 const pool=new TenantSqlPool({connect:async()=>({query:async(sql)=>{queries.push(sql);return {rows:[]};},release:()=>released++})},async()=>true);
 await assert.rejects(pool.withTenantTransaction("tenant-a","actor-a",async()=>{throw new Error("failure")}),/failure/);
 assert.equal(queries.at(-1),"ROLLBACK");assert.equal(released,1);
});
test("tenant SQL pool refuses unverified identity before connecting",async()=>{
 let connected=false;const {TenantSqlPool}=loadModule("tenant-sql-pool.ts");
 const pool=new TenantSqlPool({connect:async()=>{connected=true;throw new Error("should not connect");}},async()=>false);
 await assert.rejects(pool.withTenantTransaction("tenant-a","actor-a",async()=>0),/Unauthenticated/);
 assert.equal(connected,false);
});
test("runtime config rejects missing secrets",()=>{
 const {loadLibraryRuntimeConfig}=loadModule("runtime-config.ts");
 assert.throws(()=>loadLibraryRuntimeConfig({}),/not configured/);
 assert.throws(()=>loadLibraryRuntimeConfig({EVOLVE_LIBRARY_DATABASE_URL:"https://example.com",EVOLVE_LIBRARY_STORAGE_BUCKET:"my-bucket",EVOLVE_LIBRARY_STORAGE_REGION:"us-east-1"}),/Invalid database/);
});
test("private bucket adapter delegates valid keys and blocks invalid keys",async()=>{
 const calls=[];const {PrivateBucketStorage}=loadModule("private-object-adapter.ts");
 const storage=new PrivateBucketStorage({write:async(...args)=>calls.push(args),read:async()=>new Uint8Array([1]),delete:async()=>{}});
 await storage.put("library/tenant-a/123e4567-e89b-12d3-a456-426614174000",new Uint8Array([1]),"text/plain");
 assert.equal(calls.length,1);
 await assert.rejects(storage.get("other/path"),/Invalid private object key/);
});
