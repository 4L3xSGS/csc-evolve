import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";
const s=readFileSync(new URL("../src/lib/library/postgres-authorized-list.ts",import.meta.url),"utf8");
test("confidentiality predicate is applied before pagination",()=>{assert.ok(s.indexOf("classification='internal' OR owner_id=$2")<s.indexOf("LIMIT $6"));assert.match(s,/permissions.includes\("library:confidential:read"\)/);});
test("pagination uses stable keyset cursor and tenant scope",()=>{assert.match(s,/\(updated_at,id\)<\(\$4::timestamptz,\$5::text\)/);assert.match(s,/tenant_id=\$1/);assert.match(s,/limit\+1/);});
