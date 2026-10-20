import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {test} from "node:test";import ts from "typescript";import vm from "node:vm";
const source=readFileSync(new URL("../src/lib/library/http-contracts.ts",import.meta.url),"utf8");
const module={exports:{}};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,Error,Number,Object,String,Array,RegExp});
const {parseCreateDocumentRequest,parseVersionNumber,classifyLibraryError}=module.exports;
test("accepts valid document request",()=>{const v=parseCreateDocumentRequest({id:"doc-1",title:"Processos",description:"",category:"processos",classification:"internal"});assert.equal(v.id,"doc-1");});
test("rejects tenant or owner supplied by client",()=>{assert.throws(()=>parseCreateDocumentRequest({id:"doc-1",title:"A",description:"",category:"processos",classification:"internal",tenantId:"other"}),/Unexpected/);});
test("rejects invalid version",()=>{assert.equal(parseVersionNumber("2"),2);assert.throws(()=>parseVersionNumber("0"),/Invalid/);assert.throws(()=>parseVersionNumber("1.2"),/Invalid/);});
test("maps internal failures without leaking secrets",()=>{const r=classifyLibraryError(new Error("password secret leaked"));assert.equal(r.status,500);assert.equal(r.body.message,"Internal server error");});
