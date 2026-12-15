import type { createPrismaStore } from "@/lib/prisma/radar-postgres";

export type Calibration = Awaited<ReturnType<ReturnType<typeof createPrismaStore>["calibration"]>>;
type ResponseValue=Calibration["criteria"][number]["first"];
const labels={ne:"NE",na:"NA",pending:"Pendente",contradictory:"Contradição"};
const show=(v:ResponseValue)=>typeof v==="number"?String(v):labels[v];

export function PrismaCalibration({result}:{result:Calibration}) {
  const stats=[
    ["Notas iguais",`${result.exact} de ${result.paired}`],
    ["Diferença de 2 ou mais níveis",result.large],
    ["Divergências de estado",result.differentStates],
    ["Dessas, com NE ou NA",result.neNa],
  ];
  return <section aria-labelledby="calibration-heading" className="mt-5 min-w-0 space-y-4 border-t border-slate-500/40 pt-4">
    <h3 id="calibration-heading" className="text-lg font-semibold">Concordância entre avaliadores</h3>
    <p className="break-words text-sm">{result.scope} · {result.periodStart} a {result.periodEnd} · Rubrica {result.modelVersion}</p>
    <p className="font-semibold">{result.agreement===null?"Sem pares de notas numéricas":
      `${result.agreement.toLocaleString("pt-BR",{style:"percent",maximumFractionDigits:1})} de concordância exata entre notas numéricas`}</p>
    <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {stats.map(([name,value])=><div className="min-w-0 rounded-lg border border-slate-500/40 p-3" key={name}>
        <dt className="text-xs">{name}</dt><dd className="mt-1 text-lg font-semibold">{value}</dd>
      </div>)}
    </dl>
    <p className="text-sm">A porcentagem considera apenas critérios com duas notas. NE indica evidência insuficiente ou resposta ausente. NA indica não aplicabilidade proposta. Confira as fontes e discuta as diferenças antes do consenso.</p>
    <ol className="divide-y divide-slate-500/30">
      {result.criteria.map(row=><li key={row.id} className="grid gap-1 py-3 text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
        <strong>{row.id} · {row.name}</strong>
        <span>1º · {show(row.first)} &nbsp; 2º · {show(row.second)}</span>
        <span className={row.stateMismatch||(row.distance??0)>=2||row.differentSources?"font-semibold text-amber-800 dark:text-amber-300":""}>
          {row.distance===null?(row.stateMismatch?"Estados diferentes":"Mesmo estado"):row.distance===0?"Notas iguais":`Diferença de ${row.distance}`}
          {row.differentSources && " · Fontes diferentes"}
        </span>
      </li>)}
    </ol>
    <p className="text-xs">A análise preserva as respostas individuais. A independência da coleta e a equivalência das amostras precisam ser verificadas pela equipe.</p>
  </section>;
}
