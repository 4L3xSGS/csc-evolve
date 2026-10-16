import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read=path=>readFileSync(path,"utf8");
test("all macrocapabilities have method, evidence, value and governance",()=>{
 const narrative=read("src/lib/capability-narratives.ts");
 for(const slug of ["assess","execute","monitor","optimize"]) assert.match(narrative,new RegExp("\\b"+slug+": \\{"));
 for(const key of ["challenge","question","method","evidence","value","caution"])assert.match(narrative,new RegExp("\\b"+key+":"));
});
test("journey displays business narrative and evidence for each stage",()=>{
 const page=read("src/app/jornada/[slug]/page.tsx");
 for(const key of ["narrative.question","narrative.challenge","narrative.method","narrative.evidence","narrative.value","narrative.caution"])assert.ok(page.includes(key),key);
 assert.match(page,/capabilityNarratives\[stage.slug\]/);
});
