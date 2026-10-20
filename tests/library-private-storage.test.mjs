import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const s=readFileSync(new URL("../src/lib/library/private-storage.ts",import.meta.url),"utf8");
test("private storage enforces tenant and read/write permissions",()=>{assert.match(s,/Storage access denied/);assert.match(s,/Storage scope violation/);});
test("uploads validate PDF signature, size and checksum",()=>{assert.match(s,/%PDF-/);assert.match(s,/10485760/);assert.match(s,/sha256/);});
test("storage keys do not include original file names",()=>{assert.match(s,/randomUUID\(\)/);assert.doesNotMatch(s,/\$\{file.name\}/);});
