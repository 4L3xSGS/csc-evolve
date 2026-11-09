"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type Stage = "assess" | "execute" | "monitor" | "optimize";
type Operation = "assess.create" | "execute.create" | "monitor.metric.create" | "monitor.observation.record" | "optimize.proposal.create";
const operations: { value: Operation; label: string; stage: Stage }[] = [
  { value: "assess.create", label: "Registrar diagnóstico", stage: "assess" },
  { value: "execute.create", label: "Criar ação de plano aprovado", stage: "execute" },
  { value: "monitor.metric.create", label: "Definir indicador", stage: "monitor" },
  { value: "monitor.observation.record", label: "Registrar medição", stage: "monitor" },
  { value: "optimize.proposal.create", label: "Propor melhoria", stage: "optimize" },
];
const inputClass = "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none";
const labelClass = "block text-sm font-medium text-slate-200";
function Field({ id, label, value, onChange, type = "text", required = true }: { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return <label className={labelClass} htmlFor={id}>{label}
    <input id={id} className={inputClass} value={value} onChange={e => onChange(e.target.value)} type={type} required={required} maxLength={256} />
  </label>;
}
export default function EvolveLifecycleWorkspace() {
  const [operation, setOperation] = useState<Operation>("assess.create");
  const [objectiveId, setObjectiveId] = useState("");
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [caseId, setCaseId] = useState("");
  const [evidenceRefs, setEvidenceRefs] = useState("");
  const [description, setDescription] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("%");
  const [baseline, setBaseline] = useState("");
  const [target, setTarget] = useState("");
  const [direction, setDirection] = useState<"increase" | "decrease">("increase");
  const [metricId, setMetricId] = useState("");
  const [value, setValue] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [measuredAt, setMeasuredAt] = useState("");
  const [rationale, setRationale] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const selected = operations.find(x => x.value === operation)!;
  const changeOperation = (v: Operation) => { setOperation(v); setNotice(null); };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setNotice(null);
    const objective = objectiveId.trim();
    if (!objective || !id.trim()) { setNotice({ ok: false, message: "Informe o objetivo autorizado e o identificador." }); return; }
    let payload: Record<string, unknown> = { operation, id: id.trim() };
    if (operation === "assess.create") payload = { ...payload, title: title.trim(), evidenceRefs: evidenceRefs.split(",").map(x => x.trim()).filter(Boolean) };
    if (operation === "execute.create") payload = { ...payload, caseId: caseId.trim(), description: description.trim(), ownerId: ownerId.trim(), dueAt: dueAt ? new Date(dueAt).toISOString() : null };
    if (operation === "monitor.metric.create") {
      if (!target.trim() || (baseline.trim() && !Number.isFinite(Number(baseline)))) { setNotice({ ok: false, message: "Informe valores numéricos válidos." }); return; }
      payload = { ...payload, caseId: caseId.trim(), name: name.trim(), unit: unit.trim(), baseline: baseline.trim() ? Number(baseline) : null, target: Number(target), direction };
    }
    if (operation === "monitor.observation.record") {
      if (!value.trim() || !Number.isFinite(Number(value)) || !measuredAt) { setNotice({ ok: false, message: "Informe medição e data válidas." }); return; }
      payload = { ...payload, metricId: metricId.trim(), value: Number(value), sourceRef: sourceRef.trim(), measuredAt: new Date(measuredAt).toISOString() };
    }
    if (operation === "optimize.proposal.create") payload = { ...payload, caseId: caseId.trim(), rationale: rationale.trim() };
    const endpoint = selected.stage === "assess" || selected.stage === "execute" ? "/api/evolve/lifecycle" : "/api/evolve/monitor-optimize";
    setBusy(true);
    try {
      const response = await fetch(`${endpoint}?objectiveId=${encodeURIComponent(objective)}`, {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result: { error?: string; id?: string; status?: string } = await response.json();
      if (!response.ok) {
        const explanation = response.status === 503 ? "Serviço ainda não habilitado neste ambiente." :
          response.status === 401 ? "Entre com sua conta autorizada para continuar." :
          response.status === 403 ? "Acesso ou operação não autorizados." :
          result.error ?? "Não foi possível registrar a operação.";
        setNotice({ ok: false, message: explanation });
        return;
      }
      setNotice({ ok: true, message: `Registro ${result.id ?? id} criado com status ${result.status ?? "registrado"}.${operation === "optimize.proposal.create" ? " A proposta depende de revisão humana." : ""}` });
    } catch { setNotice({ ok: false, message: "Falha de conexão. Verifique a disponibilidade do serviço; nenhum sucesso foi confirmado." }); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 md:py-12">
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="text-sm text-teal-300 hover:underline">← EVOLVE</Link>
      <p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-teal-300">EVOLVE · Workspace operacional</p>
      <h1 className="mt-2 text-3xl font-bold md:text-4xl">Jornada integrada de transformação</h1>
      <p className="mt-3 max-w-3xl text-slate-300">Registre diagnósticos, ações, indicadores e oportunidades usando APIs autenticadas. O objetivo deve estar autorizado para a sua sessão.</p>
      <div role="note" className="mt-5 rounded-xl border border-amber-400/40 bg-amber-950/30 p-4 text-sm text-amber-100">Integração em homologação · APIs desabilitadas por padrão · Nenhuma operação será simulada como persistida · Propostas de melhoria exigem revisão humana</div>
      <nav aria-label="Macrocapacidades" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["assess","execute","monitor","optimize"] as const).map(stage => <button key={stage} type="button" onClick={() => changeOperation(operations.find(o => o.stage === stage)!.value)}
          aria-pressed={selected.stage === stage} className={`rounded-xl border p-4 text-left font-semibold uppercase tracking-wider transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${selected.stage === stage ? "border-teal-400 bg-teal-950 text-teal-200" : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"}`}>{stage}</button>)}
      </nav>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-2xl border border-white/10 bg-slate-900 p-5 sm:p-7">
          <h2 className="text-xl font-semibold">Registrar operação</h2>
          <form onSubmit={submit} className="mt-6 space-y-5">
            <label htmlFor="operation" className={labelClass}>Tipo de operação
              <select id="operation" className={inputClass} value={operation} onChange={e => changeOperation(e.target.value as Operation)}>
                {operations.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <Field id="objectiveId" label="Identificador do objetivo autorizado" value={objectiveId} onChange={setObjectiveId} />
            <Field id="recordId" label="Identificador único do registro" value={id} onChange={setId} />
            {operation === "assess.create" && <>
              <Field id="title" label="Título do diagnóstico" value={title} onChange={setTitle} />
              <Field id="evidenceRefs" label="Referências de evidências autorizadas (separadas por vírgula)" value={evidenceRefs} onChange={setEvidenceRefs} required={false} />
            </>}
            {(operation === "execute.create" || operation === "monitor.metric.create" || operation === "optimize.proposal.create") &&
              <Field id="caseId" label="Identificador do diagnóstico aprovado" value={caseId} onChange={setCaseId} />}
            {operation === "execute.create" && <>
              <Field id="description" label="Descrição da ação" value={description} onChange={setDescription} />
              <Field id="ownerId" label="Responsável pela ação" value={ownerId} onChange={setOwnerId} />
              <Field id="dueAt" label="Prazo (opcional)" value={dueAt} onChange={setDueAt} type="datetime-local" required={false} />
            </>}
            {operation === "monitor.metric.create" && <>
              <Field id="name" label="Nome do indicador" value={name} onChange={setName} />
              <Field id="unit" label="Unidade" value={unit} onChange={setUnit} />
              <Field id="baseline" label="Linha de base (opcional)" value={baseline} onChange={setBaseline} type="number" required={false} />
              <Field id="target" label="Meta" value={target} onChange={setTarget} type="number" />
              <label htmlFor="direction" className={labelClass}>Direção desejada
                <select id="direction" value={direction} onChange={e => setDirection(e.target.value as typeof direction)} className={inputClass}>
                  <option value="increase">Aumentar</option><option value="decrease">Reduzir</option>
                </select>
              </label>
            </>}
            {operation === "monitor.observation.record" && <>
              <Field id="metricId" label="Identificador do indicador" value={metricId} onChange={setMetricId} />
              <Field id="value" label="Valor medido" value={value} onChange={setValue} type="number" />
              <Field id="sourceRef" label="Evidência autorizada da medição" value={sourceRef} onChange={setSourceRef} />
              <Field id="measuredAt" label="Data e hora da medição" value={measuredAt} onChange={setMeasuredAt} type="datetime-local" />
            </>}
            {operation === "optimize.proposal.create" &&
              <label htmlFor="rationale" className={labelClass}>Justificativa da proposta
                <textarea id="rationale" rows={4} maxLength={256} required value={rationale} onChange={e => setRationale(e.target.value)} className={inputClass} />
              </label>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-teal-400 px-5 py-3 font-semibold text-slate-950 hover:bg-teal-300 disabled:cursor-wait disabled:opacity-60">{busy ? "Registrando..." : "Enviar para API autenticada"}</button>
            {notice && <p role="status" aria-live="polite" className={`rounded-lg border p-3 text-sm ${notice.ok ? "border-teal-500/40 text-teal-200" : "border-amber-500/40 text-amber-100"}`}>{notice.message}</p>}
          </form>
        </section>
        <aside className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <h2 className="text-xl font-semibold">Governança e rastreabilidade</h2>
            <ol className="mt-5 space-y-4 text-sm text-slate-300">
              <li><strong className="text-teal-200">01 · ASSESS</strong><p className="mt-1">Diagnóstico e evidências verificadas pelo F1.</p></li>
              <li><strong className="text-teal-200">02 · EXECUTE</strong><p className="mt-1">Ações vinculadas a diagnósticos previamente aprovados.</p></li>
              <li><strong className="text-teal-200">03 · MONITOR</strong><p className="mt-1">Indicadores e medições com fonte rastreável.</p></li>
              <li><strong className="text-teal-200">04 · OPTIMIZE</strong><p className="mt-1">Propostas registradas para revisão humana, sem aprovação automática.</p></li>
            </ol>
          </section>
          <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-semibold">Disponibilidade operacional</h2>
            <p className="mt-3 text-sm text-slate-300">A autenticação e a autorização são validadas no servidor. O workspace não recebe nem armazena credenciais, dados de sessão ou permissões no navegador.</p>
            <p className="mt-3 text-sm text-slate-400">Este marco contempla criação de registros. Consulta, edição, dashboards analíticos e decisões humanas persistentes são entregas posteriores.</p>
          </section>
        </aside>
      </div>
    </div>
  </main>;
}
