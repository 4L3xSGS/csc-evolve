const management = [
  ["A0", "Inexistente"], ["A1", "Inicial"], ["A2", "Repetível"],
  ["A3", "Definido"], ["A4", "Gerenciado"], ["A5", "Otimizado"],
] as const;

const operational = [
  ["B0", "Manual"], ["B1", "Digitalizado"], ["B2", "Automatizado"],
  ["B3", "Inteligente"], ["B4", "Autônomo supervisionado"],
] as const;

export function PrismaAxesReference() {
  return <details className="min-w-0 rounded-2xl border border-slate-500/30 bg-slate-100 p-4 text-slate-900 dark:bg-slate-900 dark:text-slate-100 sm:p-6">
    <summary className="cursor-pointer font-bold">Réguas independentes e matriz A × B</summary>
    <p className="mt-3 text-sm"><strong>Aguardando calibração.</strong> As réguas são referências metodológicas. Nenhuma célula está selecionada; o IMP não classifica A ou B.</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <h3 className="font-semibold">Eixo A · Maturidade da gestão</h3>
        <dl className="mt-1 space-y-1 text-sm">{management.map(([code,label])=><div key={code} className="flex gap-2">
          <dt className="font-semibold">{code}</dt><dd>{label}</dd>
        </div>)}</dl>
      </div>
      <div>
        <h3 className="font-semibold">Eixo B · Inteligência operacional</h3>
        <dl className="mt-1 space-y-1 text-sm">{operational.map(([code,label])=><div key={code} className="flex gap-2">
          <dt className="font-semibold">{code}</dt><dd>{label}</dd>
        </div>)}</dl>
      </div>
    </div>
    <table className="mt-4 w-full table-fixed border-collapse text-center text-xs sm:max-w-md sm:text-sm">
      <caption className="mb-2 text-left">Matriz A × B · 30 posições possíveis, sem classificação</caption>
      <thead><tr><th scope="col" className="py-1">B / A</th>{management.map(([a])=><th key={a} scope="col" className="py-1">{a}</th>)}</tr></thead>
      <tbody>{[...operational].reverse().map(([b])=><tr key={b}>
        <th scope="row" className="py-1">{b}</th>
        {management.map(([a])=><td key={a} className="border border-slate-500/40 py-1 text-slate-600 dark:text-slate-300" aria-label={a+" / "+b+": sem classificação"}>·</td>)}
      </tr>)}</tbody>
    </table>
  </details>;
}
