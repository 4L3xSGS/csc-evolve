import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";
const s=readFileSync(new URL("../src/lib/library/postgres-version-reader.ts",import.meta.url),"utf8");
test("reader uses parameterized tenant-scoped query",()=>{assert.match(s,/withTenantTransaction/);assert.match(s,/tenant_id=\$1 AND document_id=\$2 AND version=\$3/);});
test("reader validates version scope and checksum",()=>{assert.match(s,/Library version scope violation/);assert.match(s,/checksum_sha256/);});
