import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";
const get=n=>readFileSync(new URL("../src/lib/library/"+n,import.meta.url),"utf8");
test("API principal is resolved server-side",()=>{const s=get("authorized-api.ts");assert.match(s,/session.resolve\(\)/);assert.match(s,/Authentication required/);assert.match(s,/tenantId:principal.tenantId,ownerId:principal.actorId/);});
test("private object adapter rejects unscoped keys",()=>{const s=get("private-object-adapter.ts");assert.match(s,/assertKey\(key\)/);assert.match(s,/Invalid private object key/);});
test("database and bucket configuration is server-only",()=>{const s=get("runtime-config.ts");assert.match(s,/EVOLVE_LIBRARY_DATABASE_URL/);assert.doesNotMatch(s,/NEXT_PUBLIC_EVOLVE_LIBRARY_DATABASE_URL/);});
