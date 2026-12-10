"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useDemoOperations } from "@/components/demo-operations-provider";
import { completePrismaAssessment, PRISMA_DIMENSIONS, PRISMA_LEVELS, type PrismaCriterionId, type PrismaDraft } from "@/lib/prisma-process";

const control = "w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-sm text-slate-100";

export default function PrismaAssessmentPage() {
  const { processes, savePrismaAssessment } = useDemoOperations();
  const router = useRouter();
  const [processId, setProcessId] = useState("");
  const [scope, setScope] = useState("");
  const [answers, setAnswers] = useState<PrismaDraft>({});
  const [reviewedNA, setReviewedNA] = useState(false);
  const [error, setError] = useState("");
  const hasNA = Object.values(answers).some(answer => answer.level === "NA");

  function change(id: PrismaCriterionId, field: "level" | "reference", value: string) {
    setAnswers(old => ({ ...old, [id]: { level: old[id]?.level ?? "", reference: old[id]?.reference ?? "", [field]: value } }));
    setReviewedNA(false);
  }

  function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = completePrismaAssessment({
      processId: processes.some(process => process.id === processId) ? processId : "",
      scope, answers, reviewedNA, completedAt: new Date().toISOString(),
    });
    if ("error" in result) { setError(result.error); return; }
    savePrismaAssessment(result.assessment);
    router.push("/operacoes#prisma-radar");
  }

  return <section className="mx-auto max-w-4xl space-y-6">
    <header>
      <Link href="/operacoes#prisma-radar" className="text-sm text-teal-300 hover:underline">Voltar ao painel executivo</Link>
      <p className="eyebrow mt-5">Assess / A03 · Piloto</p>
      <h2 className="mt-2 text-3xl font-bold">Avaliação PRISMA</h2>
      <p className="mt-3 text-sm text-slate-300">Avalie o pilar Processos: quatro dimensões e 12 critérios. Use somente dados fictícios. O painel guarda o resultado mais recente por processo apenas nesta navegação, sem salvar em banco.</p>
    </header>
    {processes.length === 0 ? <p>Cadastre um processo no <Link className="text-teal-300 underline" href="/operacoes/processos">catálogo demonstrativo</Link> para iniciar.</p> : <form onSubmit={finish} className="space-y-5">
      <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#142234] p-4 sm:grid-cols-2 sm:p-6">
        <label className="space-y-2 text-sm"><span>Processo avaliado</span><select required className={control} value={processId} onChange={event => { setProcessId(event.target.value); setScope(""); setAnswers({}); setReviewedNA(false); setError(""); }}>
          <option value="">Selecione no catálogo</option>
          {processes.map(process => <option key={process.id} value={process.id}>{process.name} ({process.id})</option>)}
        </select></label>
        <label className="space-y-2 text-sm"><span>Recorte e período</span><input required maxLength={160} className={control} placeholder="Ex.: solicitações internas, nov/2026" value={scope} onChange={event => setScope(event.target.value)} /></label>
      </div>
      <p className="text-sm leading-6 text-slate-300">Registre a maior nota comprovada pela rubrica de cada critério. <b>0</b> é ausência comprovada; <b>NE</b> é evidência insuficiente; <b>NA</b> é inaplicável com justificativa revisada. Uma nota ou NA exige referência. O piloto não calcula os eixos A/B.</p>
      {PRISMA_DIMENSIONS.map(dimension => <fieldset key={dimension.id} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#142234] p-4 sm:p-6">
        <legend className="px-2 font-semibold text-teal-200">{dimension.id}. {dimension.label}</legend>
        {dimension.criteria.map(criterion => <div key={criterion.id} className="grid gap-2 border-b border-white/10 pb-4 last:border-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <label className="space-y-2 text-sm"><span>{criterion.id} · {criterion.label}</span>
            <select required className={control} value={answers[criterion.id]?.level ?? ""} onChange={event => change(criterion.id, "level", event.target.value)}>
              <option value="">Escolha a nota ou situação</option>
              {PRISMA_LEVELS.map(level => <option key={level} value={level}>{level === "NE" ? "NE · evidência insuficiente" : level === "NA" ? "NA · não aplicável" : level}</option>)}
            </select>
          </label>
          <label className="space-y-2 text-sm"><span>Referência de {criterion.id}</span><input maxLength={240} required={Boolean(answers[criterion.id]?.level && answers[criterion.id]?.level !== "NE")} className={control} placeholder="Evidência ou justificativa" value={answers[criterion.id]?.reference ?? ""} onChange={event => change(criterion.id, "reference", event.target.value)} /></label>
        </div>)}
      </fieldset>)}
      {hasNA && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" required checked={reviewedNA} onChange={event => setReviewedNA(event.target.checked)} /> Revisei as justificativas de inaplicabilidade dos critérios NA.</label>}
      {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
      <button type="submit" className="rounded-xl bg-teal-300 px-5 py-3 font-bold text-slate-950 hover:bg-teal-200">Concluir avaliação e abrir radar</button>
    </form>}
  </section>;
}
