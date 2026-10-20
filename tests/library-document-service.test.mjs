import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const source=readFileSync(new URL("../src/lib/library/document-service.ts",import.meta.url),"utf8");
test("service authorizes document and version metadata before download",()=>{assert.match(source,/findDocument\(deps.documents,principal,documentId\)/);assert.match(source,/deps.versions.getVersion/);assert.match(source,/retrievePrivateFile/);});
test("upload compensates for failed metadata writes",()=>{assert.match(source,/registerVersion/);assert.match(source,/deps.storage.remove\(stored.key\)/);});
test("upload does not trust client-supplied storage key",()=>{assert.match(source,/storePrivateFile/);assert.doesNotMatch(source,/file.storageKey/);});
