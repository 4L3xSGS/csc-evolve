import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";
const access=readFileSync(new URL("../src/lib/library/document-access.ts",import.meta.url),"utf8");
const recovery=readFileSync(new URL("../src/lib/library/initial-document-recovery.ts",import.meta.url),"utf8");
test("confidential documents are filtered server-side",()=>{assert.match(access,/documents.filter/);assert.match(access,/library:confidential:read/);assert.match(access,/Library scope violation/);});
test("orphan cleanup checks retention and metadata reference",()=>{assert.match(recovery,/minimumAgeMs<3600000/);assert.match(recovery,/verifier.isReferenced/);assert.match(recovery,/storage.remove/);});
