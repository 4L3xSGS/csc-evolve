import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/prisma-process.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const mod = { exports: {} };
new Function("exports", compiled.outputText)(mod.exports);
const { completePrismaAssessment, prismaDimensionResults, PRISMA_DIMENSIONS } = mod.exports;

const fixture = () => ({
  processId: "PR-002", scope: "Amostra fictícia de novembro", reviewedNA: true, completedAt: "2026-12-10T02:00:00Z",
  answers: Object.fromEntries(PRISMA_DIMENSIONS.flatMap(d => d.criteria.map(c => [c.id, { level: "5", reference: "Amostra demonstrativa" }]))),
});

test("PRISMA classifica as quatro dimensões com o mínimo; mantém zero comprovado", () => {
  const input = fixture();
  input.answers.P01.level = "0";
  input.answers.P05.level = "3";
  input.answers.P08.level = "2";
  const { assessment } = completePrismaAssessment(input);
  assert.equal(assessment.processId, input.processId);
  assert.equal(assessment.scope, input.scope);
  assert.deepEqual(prismaDimensionResults(assessment).map(x => [x.id, x.score]), [["D1", 0], ["D2", 3], ["D3", 2], ["D4", 5]]);
});

test("NE não vira zero; NA revisado é excluído e dimensão toda NA fica sem nota", () => {
  const input = fixture();
  input.answers.P02 = { level: "NE", reference: "" };
  for (const id of ["P04", "P05", "P06", "P07"]) input.answers[id].level = "NA";
  const { assessment } = completePrismaAssessment(input);
  assert.deepEqual(prismaDimensionResults(assessment).map(x => [x.score, x.status]), [[null, "NE"], [null, "NA"], [5, "classificado"], [5, "classificado"]]);
});

test("avaliação sem recorte, critério ausente, nota inválida ou evidência não conclui", () => {
  const input = fixture();
  assert.ok(completePrismaAssessment({ ...input, scope: " " }).error);
  delete input.answers.P12;
  assert.match(completePrismaAssessment(input).error, /P12/);
  for (const level of ["-1", "7", "3.5", "3 "]) {
    input.answers.P12 = { level, reference: "Amostra" };
    assert.match(completePrismaAssessment(input).error, /P12/);
  }
  input.answers.P12 = { level: "0", reference: " " };
  assert.match(completePrismaAssessment(input).error, /evidência/);
});

test("NA exige justificativa e revisão; o resultado não compartilha objetos com o formulário", () => {
  const input = fixture();
  input.answers.P01 = { level: "NA", reference: "" };
  assert.match(completePrismaAssessment(input).error, /justificativa/);
  input.answers.P01.reference = "Não aplicável neste recorte";
  assert.match(completePrismaAssessment({ ...input, reviewedNA: false }).error, /revisão/);
  const { assessment } = completePrismaAssessment(input);
  input.answers.P01.level = "2";
  assert.equal(assessment.answers.P01.level, "NA");
});
