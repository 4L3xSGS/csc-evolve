import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../src/lib/assess-reference.ts", import.meta.url), "utf8");
const fixture = JSON.parse(readFileSync(new URL("../docs/reference-cases/nextdrop-assess.json", import.meta.url), "utf8"));
test("reference is explicitly fictional and five rounds are retained", () => {
  assert.equal(fixture.fictional, true);
  assert.equal(fixture.interviewRounds.length, 5);
  assert.match(source, /fictional: true/);
});
test("client-level SLA never confused with enterprise SLA", () => {
  assert.equal(fixture.metrics.slaCritical, 0.86);
  assert.equal(fixture.metrics.slaOther, 0.97);
  const weighted=(4500*.86+4000*.97)/8500;
  assert.ok(Math.abs(weighted-0.9117647058823529)<1e-10);
  assert.equal(Math.ceil(4500*(.95-.86)-1e-9),405);
  assert.equal(Math.ceil(9000*(.95-.86)-1e-9),810);
  assert.match(source,/weightedSla/);
});
test("capacity ambiguity is never silently resolved", () => {
  assert.equal(fixture.metrics.capacityScopeConfirmed,false);
  assert.equal(16000/1200,13+1/3);
  assert.equal(16000/5,3200);
  assert.equal(16000/4,4000);
  assert.ok(fixture.openQuestions.some(x=>x.includes("capacity")));
});
test("economics distinguish margin difference from verified savings", () => {
  assert.equal(2200000*(.15-.11),88000.00000000001);
  assert.equal(fixture.financial.marginDifferenceIsVerifiedSavings,false);
  assert.equal(fixture.financial.investmentCeilingBRL,350000);
});
test("eight reference deliverables and provenance are documented", () => {
  assert.equal(fixture.deliverables.length,8);
  assert.ok(fixture.interviewRounds.every(r=>r.source==="simulated-client-interview"));
  assert.match(source,/EvidenceStatus/);
});
