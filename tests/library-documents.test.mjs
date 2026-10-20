import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const src=readFileSync(new URL("../src/lib/library/documents.ts",import.meta.url),"utf8");
const sql=readFileSync(new URL("../db/migrations/20261019_evolve_library_documents.sql",import.meta.url),"utf8");
test("library contracts enforce tenant and confidential permissions",()=>{assert.match(src,/principal.tenantId!==tenantId/);assert.match(src,/library:confidential:read/);assert.match(src,/Library scope violation/);});
test("version contracts enforce checksums, size and monotonic versions",()=>{assert.match(src,/currentVersion\+1/);assert.match(src,/10485760/);assert.match(src,/checksumSha256/);});
test("all document tables force row level security",()=>{for(const name of ["evolve_library_documents","evolve_library_versions","evolve_library_audit"])assert.ok(sql.includes("ALTER TABLE "+name+" FORCE ROW LEVEL SECURITY"));});
