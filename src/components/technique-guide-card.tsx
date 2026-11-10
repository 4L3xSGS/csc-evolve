"use client";
import {useState} from "react";

export type TechniqueGuide={concept:string;application:string;output:string;reference:string};
type Props={name:string;guide:TechniqueGuide;stage:string;product:string};

const groups:Record<string,string[]>={
 discovery:["Entrevistas estruturadas","Modelo de maturidade","Análise de evidências","SIPOC","BPMN","Value Stream Mapping","Análise de causa-raiz","Análise exploratória"],
 decision:["Matriz impacto × esforço","Business case preliminar","Priorização por valor","Avaliação de casos de uso","Gestão de riscos"],
 design:["RACI","Design de serviços","Mapeamento de requisitos","User stories","Critérios de aceite","Roadmap de implementação","Gestão da mudança","Plano de escala","Modelo de replicabilidade"],
 measurement:["Árvore de indicadores","Definição de baseline","Matriz de métricas","Design de dashboards","Análise de tendências","Gestão visual","Benefit tracking","Análise de variação","Rituais de performance"],
 improvement:["PDCA","Kaizen","Governança de IA"]
};
const workflow={
 discovery:["Delimite o processo, objetivo e partes interessadas.","Colete dados e relatos verificáveis sobre o fluxo atual.","Aplique a técnica ao recorte selecionado e confronte hipóteses com evidências.","Valide o achado com responsáveis e registre lacunas e exceções."],
 decision:["Defina alternativas e critérios de decisão antes de pontuar.","Colete evidências de benefício, esforço, risco e restrições.","Compare alternativas, incluindo a opção de não intervir.","Registre a decisão, as opções rejeitadas e a aprovação humana."],
 design:["Defina o resultado desejado e as interfaces afetadas.","Descreva atividades, responsabilidades, dados e exceções.","Revise o desenho com executores, segurança e áreas impactadas.","Formalize o artefato e seus critérios de aceite antes do piloto."],
 measurement:["Defina objetivo, indicador e regra de cálculo.","Registre fonte, período, baseline, meta e responsável.","Verifique consistência e analise variações e segmentações.","Documente decisões e ações com base nos resultados observados."],
 improvement:["Formule hipótese de melhoria e métrica de sucesso.","Prepare experimento limitado com riscos e responsável definidos.","Execute o piloto, registre resultados e compare com a baseline.","Decida com revisão humana se ajusta, descarta ou amplia a mudança."]
} as const;
const inputs={
 discovery:["Processo / fronteira","Evidências disponíveis","Problema observado"],
 decision:["Alternativas consideradas","Critérios e restrições","Dados de impacto e esforço"],
 design:["Processo-alvo / objetivo","Papéis e sistemas envolvidos","Exceções e requisitos"],
 measurement:["Indicador e fórmula","Fonte e período da baseline","Meta e responsável"],
 improvement:["Hipótese de melhoria","Métrica e baseline","Escopo do piloto"]
} as const;
function category(name:string){return Object.entries(groups).find(([,names])=>names.includes(name))?.[0] as keyof typeof workflow|undefined;}
function diagram(name:string){
 if(name==="SIPOC")return ["Fornecedor","Entrada","Processo","Saída","Cliente"];
 if(name==="BPMN")return ["Início","Atividade","Decisão","Saída / exceção"];
 if(name==="Value Stream Mapping")return ["Recebimento","Fila / espera","Processamento","Despacho"];
 if(name==="PDCA")return ["Planejar","Executar","Verificar","Agir"];
 if(name==="RACI")return ["Atividade","Responsável","Aprovador","Consultados"];
 if(name==="Árvore de indicadores")return ["SLA","Triagem","Roteirização","Reentregas"];
 return null;
}
export function TechniqueGuideCard({name,guide,stage,product}:Props){
 const group=category(name);
 const [open,setOpen]=useState(false);
 const [goal,setGoal]=useState("");
 const [evidence,setEvidence]=useState<"unknown"|"low"|"adequate">("unknown");
 const [complexity,setComplexity]=useState<"low"|"high">("low");
 const [values,setValues]=useState(["","",""]);
 const [checked,setChecked]=useState<boolean[]>([false,false,false,false]);
 const steps=group?workflow[group]:workflow.discovery;
 const fields=group?inputs[group]:inputs.discovery;
 const nodes=diagram(name);
 const evidenceReady=evidence==="adequate";
 const recommendation=!goal.trim()?"Informe o objetivo para avaliar a adequação.":!evidenceReady?"Não aplicar automaticamente: primeiro validar as evidências e o escopo.":complexity==="low"?"Considere uma abordagem simples antes desta técnica; use-a apenas se agregar valor mensurável.":"Técnica candidata para análise humana, sujeita a comparação com alternativas e critérios de aceite.";
 const completed=checked.filter(Boolean).length;
 return <article className="rounded-xl border border-white/15 bg-slate-900/30 p-3 sm:p-4">
  <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left">
   <span><span className="block font-semibold text-teal-200">{name}</span><span className="mt-1 block text-xs text-slate-400">{guide.output}</span></span>
   <span aria-hidden="true" className="text-lg text-teal-300">{open?"−":"+"}</span>
  </button>
  {open&&<div className="mt-4 space-y-4 text-slate-300">
   <div><p className="font-semibold text-slate-100">O que é</p><p className="mt-1">{guide.concept}</p></div>
   <div><p className="font-semibold text-slate-100">Aplicação ilustrativa · NextDrop (fictício)</p><p className="mt-1">{guide.application}</p></div>
   <section aria-label={"Passo a passo de "+name}>
    <div className="flex items-center justify-between gap-2"><h4 className="font-semibold text-slate-100">Passo a passo</h4><span className="text-xs text-slate-400">{completed}/4 etapas</span></div>
    <ol className="mt-2 space-y-2">{steps.map((step,i)=><li key={i}><label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 p-2"><input type="checkbox" checked={checked[i]} onChange={e=>setChecked(old=>old.map((v,j)=>j===i?e.target.checked:v))} className="mt-1 accent-teal-400"/><span><strong className="text-teal-200">{i+1}.</strong> {step}</span></label></li>)}</ol>
   </section>
   {nodes&&<section aria-label={"Diagrama ilustrativo de "+name}><h4 className="font-semibold text-slate-100">Esquema conceitual</h4><div className="mt-2 flex flex-wrap items-center gap-2">{nodes.map((node,i)=><div key={node} className="flex items-center gap-2"><span className="rounded-md border border-teal-400/30 bg-teal-950/40 px-2 py-2 text-xs text-teal-100">{node}</span>{i<nodes.length-1&&<span aria-hidden="true" className="text-teal-300">→</span>}</div>)}</div><p className="mt-2 text-xs text-slate-400">Esquema didático simplificado; não substitui um modelo BPMN ou artefato formal validado.</p></section>}
   <section><h4 className="font-semibold text-slate-100">Campos de entrada · exercício local</h4><div className="mt-2 grid gap-3">{fields.map((field,i)=><label key={field} className="block text-xs text-slate-300">{field}<textarea rows={2} value={values[i]} onChange={e=>setValues(old=>old.map((v,j)=>j===i?e.target.value:v))} placeholder={"Descreva: "+field.toLowerCase()} className="mt-1 block w-full resize-y rounded-lg border border-white/20 bg-slate-950/60 p-2 text-sm text-white placeholder:text-slate-500"/></label>)}</div><p className="mt-2 text-xs text-slate-400">Rascunho somente nesta tela. Não é enviado ao Orchestrator, não é persistido nem constitui evidência validada.</p></section>
   <section className="rounded-lg border border-emerald-400/20 bg-emerald-950/15 p-3"><h4 className="font-semibold text-emerald-200">Entregável esperado</h4><p className="mt-1">{guide.output}</p><p className="mt-2 text-xs text-slate-400">Critério de qualidade: escopo, fontes, responsável, limitações e revisão documentados.</p></section>
   <section className="rounded-lg border border-sky-400/20 bg-sky-950/15 p-3">
    <h4 className="font-semibold text-sky-200">Pré-avaliação metodológica · simulação local</h4>
    <p className="mt-1 text-xs text-slate-400">Heurística demonstrativa, não uma recomendação emitida pelo agente de IA operacional.</p>
    <label className="mt-3 block text-xs">Objetivo da análise<input value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Ex.: reduzir o tempo de expedição" className="mt-1 w-full rounded-lg border border-white/20 bg-slate-950/60 p-2 text-sm text-white placeholder:text-slate-500"/></label>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
     <label className="text-xs">Qualidade das evidências<select value={evidence} onChange={e=>setEvidence(e.target.value as typeof evidence)} className="mt-1 w-full rounded-lg border border-white/20 bg-slate-950 p-2 text-sm text-white"><option value="unknown">Não avaliada</option><option value="low">Insuficiente</option><option value="adequate">Adequada (autodeclarada)</option></select></label>
     <label className="text-xs">Complexidade do problema<select value={complexity} onChange={e=>setComplexity(e.target.value as typeof complexity)} className="mt-1 w-full rounded-lg border border-white/20 bg-slate-950 p-2 text-sm text-white"><option value="low">Baixa</option><option value="high">Alta</option></select></label>
    </div>
    <p role="status" className="mt-3 rounded-lg bg-slate-900/70 p-3 text-sm text-slate-100">{recommendation}</p>
    <p className="mt-2 text-xs text-slate-400">Alternativas a considerar: coleta de evidências, simplificação operacional ou nenhuma técnica formal. Qualquer seleção real exige comparação justificada, autorização e revisão humana.</p>
   </section>
   <p className="text-xs text-slate-400"><strong>Referencial conceitual:</strong> {guide.reference}</p>
   <p className="text-xs text-slate-500">Etapa {stage.toUpperCase()} · {product}. As escolhas e os exemplos são didáticos e não comprovam o uso da técnica pela empresa citada.</p>
  </div>}
 </article>;
}
