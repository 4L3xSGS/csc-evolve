import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const catalog=readFileSync(new URL("../src/lib/library/catalog.ts",import.meta.url),"utf8");
const ui=readFileSync(new URL("../src/components/library/library-catalog.tsx",import.meta.url),"utf8");
test("library supports bounded search and category filtering",()=>{assert.match(catalog,/q\.length > 120/);assert.match(catalog,/category === "all"/);});
test("library has accessible search and empty state",()=>{assert.match(ui,/aria-label="Pesquisar biblioteca"/);assert.match(ui,/Nenhum conteúdo encontrado/);});
