"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useDemoOperations } from "@/components/demo-operations-provider";
import { prismaDimensionResults, type PrismaAssessment } from "@/lib/prisma-process";

const radius = 96, middle = 136;
const axes = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const point = (index: number, distance: number) => axes[index].map(direction => middle + distance * direction);
const ring = (level: number) => axes.map((_, i) => point(i, radius * level / 6).join(",")).join(" ");

function Radar({ assessment, processName }: { assessment: PrismaAssessment; processName: string }) {
  const graphLabel = useId();
  const results = prismaDimensionResults(assessment);
  const complete = results.every(result => result.score !== null);
  const marks = results.flatMap(({ id, score }, index) => score === null ? [] : [{ id, score, coords: point(index, radius * score / 6) }]);
  return <div className="mt-5 grid min-w-0 items-center gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
    <figure className="mx-auto w-full max-w-[21rem]">
      <svg viewBox="0 0 272 272" className="w-full" role="img" aria-labelledby={graphLabel}>
        <title id={graphLabel}>Radar de {processName}: {results.map(({ id, score, status }) => `${id} ${score ?? status}`).join("; ")}</title>
        {[1, 2, 3, 4, 5, 6].map(level => <polygon key={level} points={ring(level)} fill="none" stroke="#547181" strokeOpacity=".65" />)}
        {axes.map((_, index) => {
          const [x, y] = point(index, radius);
          const [lx, ly] = point(index, radius + 19);
          return <g key={index}>
            <line x1={middle} y1={middle} x2={x} y2={y} stroke="#6d8f9e" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">{results[index].id}</text>
          </g>;
        })}
        {complete && <polygon data-testid="prisma-radar-area" points={marks.map(mark => mark.coords.join(",")).join(" ")} fill="#2dd4bf" fillOpacity=".24" stroke="#5eead4" strokeWidth="2.5" />}
        {[0, 1, 2, 3, 4, 5, 6].map(level => <text key={level} x={middle + 6} y={middle - radius * level / 6 + 3} fontSize="9" fill="#e2e8f0" stroke="#142234" strokeWidth="3" paintOrder="stroke">{level}</text>)}
        {marks.map(({ id, score, coords: [x, y] }) => <circle key={id} data-axis={id} cx={x} cy={y} r="4.5" fill="#99f6e4" stroke="#0f172a" strokeWidth="1.5"><title>{id}: {score}/6</title></circle>)}
      </svg>
      <figcaption className="text-center text-xs text-slate-300">Escala 0 a 6 · {complete ? "Quatro dimensões classificadas" : "Perfil parcial: sem área fechada"}</figcaption>
    </figure>
    <div className="min-w-0">
      <dl className="space-y-2">
        {results.map(result => <div key={result.id} className="rounded-xl border border-white/10 bg-slate-950/30 p-3">
          <div className="flex items-start justify-between gap-3">
            <dt className="text-sm font-semibold"><span className="text-teal-300">{result.id}</span> · {result.label}</dt>
            <dd className="whitespace-nowrap font-bold text-teal-200">{result.score === null ? result.status : `${result.score}/6`}</dd>
          </div>
          <details className="mt-2 text-xs leading-5 text-slate-300">
            <summary className="cursor-pointer">{result.status === "NE" ? "Evidência insuficiente" : result.status === "NA" ? "Nenhum critério aplicável" : "Critérios e referências"}</summary>
            <ul className="mt-2 space-y-1">
              {result.criteria.map(criterion => {
                const answer = assessment.answers[criterion.id];
                return <li key={criterion.id} className="break-words"><b>{criterion.id} · {criterion.label}: {answer.level}</b>{answer.reference && <>. {answer.reference}</>}</li>;
              })}
            </ul>
          </details>
        </div>)}
      </dl>
      <p className="mt-3 text-xs leading-5 text-slate-300">Cada dimensão usa a menor nota aplicável. NE deixa a dimensão sem nota; NA revisado fica fora do cálculo. O radar não converte notas para A/B.</p>
    </div>
  </div>;
}

export function PrismaProcessRadar() {
  const { processes, prismaAssessments } = useDemoOperations();
  const [selectedProcess, setSelectedProcess] = useState("");
  const options = prismaAssessments.flatMap(assessment => {
    const process = processes.find(item => item.id === assessment.processId);
    return process ? [{ assessment, process }] : [];
  });
  const selected = options.find(({ process }) => process.id === selectedProcess) ?? options[0];
  return <section id="prisma-radar" aria-labelledby="prisma-radar-title" className="scroll-mt-4 rounded-2xl border border-teal-300/20 bg-[#142234] p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="eyebrow">Assess / A03 · Piloto</p>
        <h3 id="prisma-radar-title" className="mt-1 text-xl font-bold">Radar de maturidade PRISMA</h3>
        <p className="mt-2 text-sm text-slate-300">Perfil do pilar Processos, separado dos indicadores demonstrativos de 1 a 3.</p>
      </div>
      <Link href="/operacoes/prisma" className="rounded-xl border border-teal-300/30 px-4 py-2 text-sm font-semibold text-teal-200 hover:bg-teal-400/10">Avaliar processo no PRISMA</Link>
    </header>
    {selected ? <>
      <div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="block min-w-0 max-w-full space-y-1 text-sm"><span>Processo com avaliação concluída</span>
          <select className="block max-w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2" value={selected.process.id} onChange={event => setSelectedProcess(event.target.value)}>
            {options.map(({ process }) => <option key={process.id} value={process.id}>{process.name} ({process.id})</option>)}
          </select>
        </label>
        <p className="min-w-0 max-w-full break-words text-xs text-slate-300">{selected.assessment.version}<br /><b>Recorte:</b> {selected.assessment.scope}</p>
      </div>
      <Radar assessment={selected.assessment} processName={selected.process.name} />
    </> : <p className="mt-5 rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-300">Nenhuma avaliação concluída nesta sessão. Ao concluir o PRISMA de um processo, o radar aparece aqui.</p>}
  </section>;
}
