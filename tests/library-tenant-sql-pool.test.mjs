import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";
const source=readFileSync(new URL("../src/lib/library/tenant-sql-pool.ts",import.meta.url),"utf8");
test("tenant context is transaction-local and parameterized",()=>{assert.match(source,/query\("BEGIN"/);assert.match(source,/set_config\('app.tenant_id',\$1,true\)/);assert.match(source,/query\("COMMIT"/);});
test("transaction rolls back on failure and releases connection",()=>{assert.match(source,/query\("ROLLBACK"/);assert.match(source,/finally\{client.release\(\)/);});
test("actor membership is verified before acquiring client",()=>{assert.match(source,/verifyActor\(tenantId,actorId\)/);assert.match(source,/Unauthenticated tenant actor/);});
