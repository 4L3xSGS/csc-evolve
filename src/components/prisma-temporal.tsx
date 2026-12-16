"use client";

import { useId } from "react";

type Snapshot = {
  assessmentId: string;
  processId: string;
  scope: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  complete: boolean;
  maturityIndex: number | null;
  modelVersion: string;
  calculationVersion: string;
  applicability: readonly string[];
  dimensions: readonly { id: string; name: string; score: number | null }[];
};

function validScore(score: number | null): score is number {
  return typeof score==="number" && Number.isFinite(score) && score>=0 && score<=6;
}

const sameArray=(a:readonly string[],b:readonly string[])=>a.length===b.length && a.every((it,i)=>it===b[i]);

export function comparePrismaHistory(first: Snapshot, second: Snapshot) {
  if (first.assessmentId===second.assessmentId || first.processId!==second.processId)
    throw Error("Selecione duas avaliações distintas do mesmo processo.");
  if ([first,second].some(row=>row.status!=="validated" || !row.complete || !validScore(row.maturityIndex) ||
    row.dimensions.length!==4 || !row.dimensions.every(d=>validScore(d.score))))
    throw Error("A comparação temporal exige duas avaliações homologadas com evidências ativas.");
  if (first.scope!==second.scope || first.modelVersion!==second.modelVersion ||
    first.calculationVersion!==second.calculationVersion ||
    !sameArray([...first.applicability].sort(),[...second.applicability].sort()) ||
    !sameArray(first.dimensions.map(d=>d.id),second.dimensions.map(d=>d.id)))
    throw Error("O recorte, as versões e os critérios aplicáveis precisam ser equivalentes.");
  if (first.periodStart===second.periodStart && first.periodEnd===second.periodEnd)
    throw Error("Selecione avaliações de períodos diferentes para medir a evolução.");
  const [before,after]=[first,second].sort((a,b)=>a.periodEnd.localeCompare(b.periodEnd) ||
    a.periodStart.localeCompare(b.periodStart));
  return {
    before,after,
    overlaps:after.periodStart<=before.periodEnd,
    impBefore:before.maturityIndex as number,
    impAfter:after.maturityIndex as number,
    dimensions:before.dimensions.map((d,i)=>({
      id:d.id,name:d.name,before:d.score as number,after:after.dimensions[i].score as number,
    })),
  };
}

const number=(n:number,signDisplay:Intl.NumberFormatOptions["signDisplay"]="auto")=>n.toLocaleString("pt-BR",{
  minimumFractionDigits:2,maximumFractionDigits:2,signDisplay,
});

export function PrismaTemporalTrend({value}:{value:ReturnType<typeof comparePrismaHistory>}) {
  const heading=useId(), chartTitle=useId();
  const {before,after,impBefore,impAfter,overlaps,dimensions}=value;
  const delta=number(impAfter-impBefore,"exceptZero");
  const y=(score:number)=>113-score/6*90;
  const rows=[...dimensions,{id:"IMP",name:"Índice de Maturidade de Processos",before:impBefore,after:impAfter}];
  return <section aria-labelledby={heading} className="min-w-0 space-y-4 rounded-2xl border border-slate-500/30 bg-slate-100 p-4 text-slate-900 dark:bg-slate-900 dark:text-slate-100 sm:p-6">
    <h3 id={heading} className="text-lg font-bold">Evolução de maturidade do processo</h3>
    <p className="break-words text-sm">Recorte: {before.scope} · Rubrica {before.modelVersion} · Cálculo {before.calculationVersion}</p>
    <ul className="space-y-1 text-sm">
      <li><strong>Anterior:</strong> {before.periodStart} a {before.periodEnd}</li>
      <li><strong>Posterior:</strong> {after.periodStart} a {after.periodEnd}</li>
    </ul>
    {overlaps && <p className="rounded border border-amber-600 p-2 text-sm">Os períodos se sobrepõem. A diferença não mede o efeito isolado de uma ação.</p>}
    <svg viewBox="0 0 230 144" role="img" aria-labelledby={chartTitle} className="mx-auto w-full max-w-sm">
      <title id={chartTitle}>IMP anterior {number(impBefore)}; posterior {number(impAfter)}; diferença {delta} na escala de 0 a 6.</title>
      {[0,1,2,3,4,5,6].map(n=><g key={n}>
        <line x1="45" x2="200" y1={y(n)} y2={y(n)} stroke="currentColor" strokeOpacity=".3"/>
        <text x="32" y={y(n)+3} fill="currentColor" textAnchor="end" fontSize="9">{n}</text>
      </g>)}
      <path d={`M56,${y(impBefore)} L188,${y(impAfter)}`} stroke="currentColor" strokeWidth="2.5" fill="none"/>
      <circle cx="56" cy={y(impBefore)} r="4" fill="#159A91"/>
      <rect x="184" y={y(impAfter)-4} width="8" height="8" fill="#159A91"/>
      <text x="56" y="132" fill="currentColor" textAnchor="middle" fontSize="11">Anterior</text>
      <text x="188" y="132" fill="currentColor" textAnchor="middle" fontSize="11">Posterior</text>
    </svg>
    <table className="w-full border-collapse text-left text-xs sm:text-sm">
      <caption className="mb-2 text-left">Diferenças em pontos na escala de 0 a 6 (posterior menos anterior)</caption>
      <thead><tr>
        <th scope="col" className="py-1">Dimensão</th>
        <th scope="col" className="px-1 py-1 text-right">Antes</th>
        <th scope="col" className="px-1 py-1 text-right">Depois</th>
        <th scope="col" className="px-1 py-1 text-right">Diferença</th>
      </tr></thead>
      <tbody>{rows.map(row=><tr key={row.id} className="border-t border-slate-500/40">
        <th scope="row" className="break-words py-1">{row.id} · {row.name}</th>
        <td className="px-1 py-1 text-right">{number(row.before)}</td>
        <td className="px-1 py-1 text-right">{number(row.after)}</td>
        <td className="px-1 py-1 text-right">{number(row.after-row.before,"exceptZero")}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}
