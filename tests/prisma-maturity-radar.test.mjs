import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const file = readFileSync(new URL(`../src/lib/prisma/${name}.ts`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(file, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const result = {};
  new Function("exports", "require", outputText)(result, specifier => {
    assert.ok(specifier.startsWith("./"));
    return load(specifier.slice(2));
  });
  cache.set(name, result);
  return result;
}
const { calculateDimension, calculateRadar, maturityGap, DIMENSIONS } = load("maturity-radar");
const { PROCESS_CATALOG } = load("catalog");
const { evaluateProcess } = load("process-assessment");
const scored = (id, score) => ({ id, status: "scored", score });
const levels = (...values) => values.map((value, i) =>
  typeof value === "number" ? scored(`P${i}`, value) : { id: `P${i}`, status: value, score: null });
const radar = (value) => Object.fromEntries(DIMENSIONS.map((d) => [d, [scored(d, value)]]));

test("CT01/02/05: média simples, zero conta, todos zeros permanecem zero", () => {
  for (const [input, expected] of [[[4, 3, 5], 4], [[0, 3, 6], 3], [[0, 0, 0], 0]]) {
    assert.deepEqual(calculateDimension(levels(...input)), { score: expected, coverage: 1, evaluated: 3, applicable: 3, complete: true });
  }
});

test("CT03/04: NE, pendente e contradição reduzem cobertura sem virar zero", () => {
  assert.deepEqual(calculateDimension(levels(4, "ne", 6)), { score: 5, coverage: 2/3, evaluated: 2, applicable: 3, complete: false });
  assert.deepEqual(calculateDimension(levels("ne", "pending", "contradictory")), { score: null, coverage: 0, evaluated: 0, applicable: 3, complete: false });
});

test("CT06: só NA aprovado sai do denominador e todo NA não produz nota", () => {
  const c = levels(4, "na", 6);
  c[1].approved = false;
  assert.equal(calculateDimension(c).coverage, 2/3);
  c[1].approved = true;
  assert.deepEqual(calculateDimension(c), { score: 5, coverage: 1, evaluated: 2, applicable: 2, complete: true });
  assert.deepEqual(calculateDimension([c[1]]), { score: null, coverage: null, evaluated: 0, applicable: 0, complete: false });
});

test("CT07/08: IMP requer quatro dimensões completas e validação; sem arredondar", () => {
  assert.equal(calculateRadar(radar(6), true).normalizedIndex, 100);
  assert.equal(calculateRadar(radar(6), false).maturityIndex, null);
  assert.equal(calculateRadar({ ...radar(6), D04: [] }, true).maturityIndex, null);
  const uneven = { ...radar(1), D04: [scored("a", 0), scored("b", 0), scored("c", 1)] };
  assert.equal(calculateRadar(uneven, true).maturityIndex, (3+1/3)/4);
});

test("CT09/10: gap sinalizado, incluindo superação e nota nula", () => {
  assert.equal(maturityGap(2.6, 5), 2.4);
  assert.equal(maturityGap(5, 4), -1);
  assert.equal(maturityGap(null, 4), null);
  assert.throws(() => maturityGap(Infinity, 4));
});

test("rejeita notas fora da escala, estados inválidos e duplicação no radar", () => {
  for (const score of [NaN, 6.1, -1, 7, "3"]) assert.throws(() => calculateDimension([scored("p", score)]));
  assert.throws(() => calculateDimension([{ id: "p", status: "ne", score: 0 }]));
  assert.throws(() => calculateDimension([{ id: "p", status: "na", score: null, approved: "true" }]));
  assert.throws(() => calculateDimension([scored("p", 2), scored("p", 4)]));
  assert.throws(() => calculateRadar({ ...radar(2), D02: [scored("D01", 2)] }, true), /across/);
  assert.throws(() => calculateRadar(radar(2), "yes"));
});

test("catálogo v0.3: 4 dimensões, 12 critérios, 84 âncoras, IDs legados explicitados", () => {
  assert.deepEqual(PROCESS_CATALOG.map(d => d.id), DIMENSIONS);
  const criteria = PROCESS_CATALOG.flatMap((d, i) => {
    assert.equal(d.legacyId, `D${i+1}`);
    assert.equal(d.criteria.length, 3);
    return d.criteria;
  });
  assert.deepEqual(criteria.map(c => c.id), Array.from({ length: 12 }, (_,i) => "P"+String(i+1).padStart(2,"0")));
  assert.ok(criteria.every(c => c.evidence && c.anchors.length === 7 && c.anchors.every(Boolean)));
});

const review = { activeEvidenceIds: new Set(["e-1"]), approvedNA: new Set(), validated: true };
const full = PROCESS_CATALOG.flatMap(d => d.criteria.map(c => ({...scored(c.id, 3), evidenceIds: ["e-1"], rationale:"Amostra examinada"})));
test("critérios ausentes ou com referência não confirmada não podem homologar resultado", () => {
  assert.equal(evaluateProcess(full, review).maturityIndex, 3);
  const partial = evaluateProcess(full.slice(0, 11), review);
  assert.equal(partial.maturityIndex, null);
  assert.equal(partial.dimensions[3].coverage, 2/3);
  const revoked = evaluateProcess(full, { ...review, activeEvidenceIds: new Set() });
  assert.equal(revoked.maturityIndex, null);
  assert.equal(revoked.dimensions[0].status, "no_evidence");
  assert.equal(revoked.axisA.level, null);
  assert.equal(revoked.axisB.level, null);
});

test("NA não é autorizado por observação e zero comprovado mantém texto e cobertura", () => {
  const input = [{...scored("P01", 0), evidenceIds: ["e-1"]},
    { id: "P02", status: "na", score: null, approved: true, rationale: "Justificativa" }, full[2]];
  assert.equal(evaluateProcess(input, review).dimensions[0].coverage, 2/3);
  const result = evaluateProcess(input, { ...review, approvedNA: new Set(["P02"]), validated: false });
  assert.equal(result.dimensions[0].score, 1.5);
  assert.equal(result.dimensions[0].coverage, 1);
  assert.equal(result.dimensions[0].status, "awaiting_validation");
  assert.ok(!result.applicability.includes("P02"));
  assert.throws(() => evaluateProcess([full[0], full[0]], review));
  assert.throws(() => evaluateProcess([{...full[0], id: "X99"}], review));
});

test("entrada de rascunho: metadados, evidências e formatos são validados antes de gravar", () => {
  const { parseDraft } = load("radar-contract");
  const input = { processId:"case-a",scope:"Turno A",periodStart:"2026-11-01",periodEnd:"2026-11-30",observations:full.slice(0,2).reverse() };
  assert.deepEqual(parseDraft(input).observations.map(o=>o.id),["P01","P02"]);
  assert.equal(parseDraft({...input,tenantId:"foreign"}),null);
  assert.equal(parseDraft({...input,periodEnd:"2026-11-31"}),null);
  assert.equal(parseDraft({...input,periodEnd:"2026-10-01"}),null);
  assert.equal(parseDraft({...input,observations:[{...full[0],evidenceIds:[]}]}),null);
  assert.equal(parseDraft({...input,observations:[{id:"P01",status:"na",score:null,rationale:"n/a",approved:true}]}),null);
});

test("CT11: comparação bloqueia rascunho, recortes/períodos, aplicabilidade e versões incompatíveis", () => {
  const { compareRadars } = load("radar-comparison");
  const first = {assessmentId:"1",processId:"A",status:"validated",scope:"Turno regular",periodStart:"2026-12-01",
    periodEnd:"2026-12-05",modelVersion:"0.3",calculationVersion:"1.0-draft",applicability:["P01"],dimensions:DIMENSIONS.map(id=>({id,score:0}))};
  const second = {...first,assessmentId:"2",processId:"B"};
  assert.equal(compareRadars([first,second]).series[0].dimensions[0].score,0);
  assert.equal(compareRadars([first,{...second,status:"draft"}]).reason,"validation_required");
  for (const change of [{modelVersion:"0.4"},{calculationVersion:"2"},{scope:"Noite"},{periodEnd:"2026-12-07"},{applicability:["P02"]}])
    assert.equal(compareRadars([first,{...second,...change}]).reason,"incompatible_context");
  assert.equal(compareRadars([first,first]).reason,"select_two_or_three_processes");
  assert.equal(compareRadars([first,second,{...first,processId:"C"},{...first,processId:"D"}]).reason,"select_two_or_three_processes");
});

test("metas com zero são válidas; só dimensões canônicas, escala 0–6 e duas casas", () => {
  const { parseTargets } = load("radar-contract");
  assert.deepEqual(parseTargets({targets:{D01:0,D02:5.25}}),{D01:0,D02:5.25});
  for (const targets of [{D01:6.01},{D01:-1},{D01:2.123},{D01:"2"},{D05:3}])
    assert.equal(parseTargets({targets}),null);
  assert.equal(parseTargets({targets:{},validated:true}),null);
});

test("calibração preserva o zero, separa estados, destaca diferenças de dois níveis e não inventa consenso",()=>{
  const {compareAssessors}=load("calibration");
  const score=(id,value,ref="ev-a")=>({id,status:"scored",score:value,evidenceIds:[ref]});
  const left=[score("P01",0),score("P02",2),score("P03",6),{id:"P04",status:"na",score:null,rationale:"fora do recorte"}];
  const right=[score("P03",4),score("P02",3),score("P01",0,"ev-b"),{id:"P04",status:"ne",score:null}];
  const result=compareAssessors(left,right);
  assert.equal(result.criteria.length,12);
  assert.equal(result.paired,3);
  assert.equal(result.exact,1);
  assert.equal(result.agreement,1/3);
  assert.equal(result.large,1);
  assert.equal(result.neNa,1);
  assert.equal(result.criteria[0].differentSources,true);
  assert.equal(result.criteria[3].distance,null);
  assert.equal(result.criteria[4].stateMismatch,false);
  assert.equal(compareAssessors([],[]).agreement,null);
  assert.equal(JSON.stringify(result).includes("ev-a"),false);
  assert.ok(!("maturityIndex" in result)&&!("consensus" in result));
  assert.throws(()=>compareAssessors([...left,left[0]],right));
  assert.throws(()=>compareAssessors([score("P01",7)],right));
});
