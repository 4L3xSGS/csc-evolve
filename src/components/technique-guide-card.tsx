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
const explanation:Record<keyof typeof groups,{context:string;practice:string;validation:string;decision:string}>={
 discovery:{
 context:"A análise começa pela delimitação do processo, dos clientes, dos resultados esperados e dos pontos de contato entre áreas. O recorte deve explicitar o que está dentro e fora do estudo para evitar conclusões sobre atividades não observadas.",
 practice:"A equipe confronta o funcionamento descrito pelos participantes com registros operacionais, eventos, indicadores e exceções. A técnica escolhida organiza esse material e torna visíveis diferenças entre o fluxo previsto e a execução real.",
 validation:"As interpretações são revisadas com quem executa e governa o processo. Divergências, ausência de dados e hipóteses não confirmadas permanecem identificadas, em vez de serem apresentadas como fatos.",
 decision:"O resultado orienta a decisão sobre aprofundar o diagnóstico, complementar evidências ou priorizar uma oportunidade. A técnica não deve ser aplicada apenas por constar no catálogo."
 },
 decision:{
 context:"A decisão é enquadrada a partir do objetivo do negócio e de suas restrições: prazo, investimento, riscos, capacidade operacional e impacto nas pessoas. Alternativas comparáveis são definidas antes da avaliação.",
 practice:"Cada opção é examinada segundo critérios explícitos, usando dados de desempenho, custos, benefícios esperados, esforço de implementação e incertezas. Também se considera manter a operação atual ou realizar uma mudança menor.",
 validation:"A comparação deve indicar a origem das estimativas, o grau de confiança e a sensibilidade do resultado às premissas. Pontuações não substituem a análise crítica nem constituem aprovação automática.",
 decision:"A recomendação documenta a alternativa preferida, as opções descartadas e as condições para avançar. A decisão final permanece sujeita à governança e à revisão humana."
 },
 design:{
 context:"O desenho parte de um problema validado e de um resultado-alvo mensurável. São consideradas as interfaces entre áreas, os clientes do processo, as regras de negócio e as restrições tecnológicas.",
 practice:"A técnica descreve como atividades, papéis, informações, sistemas e exceções devem se relacionar. O desenho pode combinar medidas organizacionais, simplificação de fluxo e automação somente quando justificadas.",
 validation:"O modelo proposto é discutido com executores e responsáveis, testando cenários normais e exceções. Requisitos e critérios de aceite precisam ser verificáveis e rastreáveis ao objetivo.",
 decision:"O artefato validado apoia piloto, planejamento e implantação controlada. Não equivale à autorização para executar mudanças em produção."
 },
 measurement:{
 context:"O monitoramento começa pela pergunta de gestão que precisa ser respondida, não pela escolha de um gráfico. Indicadores devem representar resultados relevantes do processo e ter definição inequívoca.",
 practice:"São especificados fórmula, unidade, fonte, período, segmentação, baseline, meta e responsável. Os dados são examinados quanto à qualidade, comparabilidade e possíveis efeitos de sazonalidade.",
 validation:"Variações são interpretadas considerando volume, mix, mudanças operacionais e qualidade da coleta. Um desvio isolado não comprova causa, e correlação não deve ser apresentada como causalidade.",
 decision:"Os resultados fundamentam ações, novas investigações e ajustes. O registro deve mostrar qual evidência sustentou a decisão e quando o efeito será reavaliado."
 },
 improvement:{
 context:"A otimização parte de um problema ou oportunidade sustentado por evidências e de uma hipótese explícita de melhoria. O objetivo é aprender com mudanças controladas, não multiplicar técnicas sem necessidade.",
 practice:"A solução é comparada com alternativas mais simples, riscos e condições operacionais. Quando adequado, é testada em escala limitada com responsáveis, métrica de sucesso e baseline definidos.",
 validation:"Os resultados do piloto são confrontados com a situação anterior e com fatores externos. Efeitos indesejados, exceções e limitações devem ser registrados antes de qualquer expansão.",
 decision:"A governança decide entre padronizar, ajustar, repetir ou abandonar a mudança. Automação e IA exigem controles adicionais e supervisão humana quando aplicáveis."
 }
};
function category(name:string){return Object.entries(groups).find(([,names])=>names.includes(name))?.[0] as keyof typeof explanation|undefined;}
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
 const nodes=diagram(name);
 const detail=explanation[(group??"discovery")];
 return <article className="rounded-xl border border-white/15 bg-slate-900/30 p-3 sm:p-4">
  <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left">
   <span><span className="block font-semibold text-teal-200">{name}</span><span className="mt-1 block text-xs text-slate-400">{guide.output}</span></span>
   <span aria-hidden="true" className="text-lg text-teal-300">{open?"−":"+"}</span>
  </button>
  {open&&<div className="mt-4 space-y-4 text-slate-300">
   <div><p className="font-semibold text-slate-100">O que é</p><p className="mt-1">{guide.concept}</p></div>
   <div><p className="font-semibold text-slate-100">Aplicação ilustrativa · NextDrop (fictício)</p><p className="mt-1">{guide.application}</p></div>
   <section aria-label={"Descrição detalhada da aplicação de "+name} className="space-y-3">
    <h4 className="font-semibold text-slate-100">Como a técnica é aplicada na prática</h4>
    <p><strong className="text-teal-200">Contexto e finalidade.</strong> {detail.context}</p>
    <p><strong className="text-teal-200">O que acontece durante a análise.</strong> {detail.practice} No exemplo NextDrop, a aplicação concreta é: {guide.application}</p>
    <p><strong className="text-teal-200">Como os resultados são validados.</strong> {detail.validation}</p>
    <p><strong className="text-teal-200">Como apoia a decisão.</strong> {detail.decision}</p>
   </section>
   {nodes&&<section aria-label={"Diagrama ilustrativo de "+name}><h4 className="font-semibold text-slate-100">Esquema conceitual</h4><div className="mt-2 flex flex-wrap items-center gap-2">{nodes.map((node,i)=><div key={node} className="flex items-center gap-2"><span className="rounded-md border border-teal-400/30 bg-teal-950/40 px-2 py-2 text-xs text-teal-100">{node}</span>{i<nodes.length-1&&<span aria-hidden="true" className="text-teal-300">→</span>}</div>)}</div><p className="mt-2 text-xs text-slate-400">Esquema didático simplificado; não substitui um modelo BPMN ou artefato formal validado.</p></section>}
   <section className="rounded-lg border border-emerald-400/20 bg-emerald-950/15 p-3"><h4 className="font-semibold text-emerald-200">Entregável esperado</h4><p className="mt-1">{guide.output}</p><p className="mt-2 text-xs text-slate-400">Critério de qualidade: escopo, fontes, responsável, limitações e revisão documentados.</p></section>
   <section className="rounded-lg border border-sky-400/20 bg-sky-950/15 p-3">
    <h4 className="font-semibold text-sky-200">Critérios para a Inteligência Metodológica</h4>
    <p className="mt-2 text-sm">A seleção depende do objetivo, das evidências disponíveis, da maturidade, do esforço e das alternativas mais simples. O EVOLVE pode recomendar esta técnica, combiná-la com outra ou justificar sua não utilização. Essa explicação é conceitual: não representa uma decisão executada pelo agente de IA.</p>
   </section>
   <p className="text-xs text-slate-400"><strong>Referencial conceitual:</strong> {guide.reference}</p>
   <p className="text-xs text-slate-500">Etapa {stage.toUpperCase()} · {product}. As escolhas e os exemplos são didáticos e não comprovam o uso da técnica pela empresa citada.</p>
  </div>}
 </article>;
}
