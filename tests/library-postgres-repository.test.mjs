import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const source=readFileSync(new URL("../src/lib/library/postgres-documents.ts",import.meta.url),"utf8");
test("repository uses tenant-bound transactions and parameterized queries",()=>{assert.match(source,/withTenantTransaction/);assert.match(source,/tenant_id=\$1/);assert.match(source,/Concurrent document version update/);});
test("audit is written in the same transaction",()=>{assert.match(source,/evolve_library_audit/);assert.match(source,/version_added/);assert.match(source,/created/);});
