"use client";
import { useState } from "react";
import type { StageSlug, Deliverable } from "@/lib/evolve";

type Method = { name: string; purpose: string; steps: string[]; output: string; source: string };
type Case = { sector: string; context: string; intervention: string; result: string; source: string; sourceLabel: string; caveat: string; methods: Method[] };
const cases: Case[] = [
  {
    sector: "Serviços financeiros · cooperativa de crédito · Estados Unidos",
    context: "Uma cooperativa de crédito buscava institucionalizar a gestão por processos: responsabilidades, governança e conhecimento operacional eram insuficientemente estruturados.",
    intervention: "Adotou o Process Classification Framework (PCF) da APQC como referência para estabelecer a arquitetura e a linha de base dos processos e apoiar a evolução da gestão.",
    result: "O estudo descreve uma trajetória plurianual de institucionalização e melhoria da gestão de processos. Não divulga uma pontuação PEMM auditada.",
    source: "https://www.apqc.org/resource-library/resource-listing/using-apqcs-process-classification-framework-pcf-elevations",
    sourceLabel: "APQC — estudo de caso da cooperativa",
    caveat: "O caso real documenta estruturação da gestão por processos; o roteiro e as pontuações abaixo são exemplos didáticos, não instrumentos ou resultados publicados da cooperativa.",
    methods: [
      {name:"Entrevistas estruturadas",purpose:"Captar percepções comparáveis de gestores e executores.",steps:["Definir escopo, perfis e perguntas comuns.","Perguntar: quem é dono do processo? Quais indicadores são acompanhados? Como se tratam exceções?","Registrar resposta, entrevistado, data, divergências e documentos citados.","Confrontar relatos entre áreas antes de formular conclusões."],output:"Roteiro respondido, divergências e solicitações de comprovação.",source:"https://www.gao.gov/assets/gao-04-394g.pdf"},
      {name:"Modelo de maturidade",purpose:"Avaliar capacidades por critérios observáveis.",steps:["Selecionar dimensões adequadas ao objetivo (ex.: governança, execução, dados).","Definir âncoras descritivas e evidências exigidas por nível.","Comparar práticas observadas com os critérios, sem usar apenas média de opiniões.","Registrar nível proposto, confiança, lacunas e validação humana."],output:"Matriz por dimensão com nível justificado e lacunas; escala EVOLVE ilustrativa, não certificação PEMM.",source:"https://hbr.org/2007/04/the-process-audit"},
      {name:"Análise de evidências",purpose:"Verificar se as práticas declaradas ocorrem de fato.",steps:["Solicitar política, procedimentos, atas, indicadores e logs.","Associar cada evidência ao critério e à fonte original.","Confrontar entrevista, documentos e registros operacionais.","Marcar comprovado, parcial ou não comprovado; solicitar complementação."],output:"Inventário rastreável de evidências e parecer de suficiência.",source:"https://www.gao.gov/assets/gao-04-394g.pdf"}
    ]
  },
  {
    sector: "Dispositivos médicos · manufatura · Estados Unidos",
    context: "Uma fabricante de dispositivos médicos precisava compreender fluxos de produção e reduzir tempos de atravessamento.",
    intervention: "Gestores receberam formação em Value Stream Mapping e mapearam famílias de produtos e oportunidades de melhoria no fluxo.",
    result: "O relato do Lean Enterprise Institute registra redução de lead time de produção de 253 para 129 dias no programa de transformação. O resultado não deve ser atribuído exclusivamente ao desenho do VSM.",
    source: "https://www.lean.org/the-lean-post/articles/lean-thinking-therapy-spreads-beyond-the-shop/",
    sourceLabel: "Lean Enterprise Institute — caso da fabricante",
    caveat: "O caso documenta VSM; os exemplos SIPOC e BPMN abaixo são reconstruções pedagógicas para demonstrar técnicas complementares, não artefatos publicados da empresa.",
    methods: [
      {name:"BPMN",purpose:"Explicitar atividades, responsáveis, decisões e exceções.",steps:["Definir evento inicial: pedido liberado; evento final: expedição confirmada.","Criar raias: atendimento, operação e expedição.","Modelar tarefas e gateways, incluindo falta de material e retrabalho.","Validar sequência e exceções com executores; conferir sintaxe BPMN 2.0."],output:"Mapa AS-IS versionado e validado, com tarefas, gateways e responsabilidades.",source:"https://www.omg.org/spec/BPMN/2.0.2"},
      {name:"SIPOC",purpose:"Delimitar o processo antes do detalhamento.",steps:["Suppliers: clientes e fornecedores de materiais.","Inputs: pedido, especificações e componentes.","Process: receber → separar → produzir → conferir → expedir.","Outputs: item conforme e registro; Customers: distribuição e cliente final."],output:"Quadro SIPOC com fronteiras, interfaces e requisitos.",source:"https://asq.org/quality-resources/sipoc"},
      {name:"Value Stream Mapping",purpose:"Quantificar esperas, estoques e tempos ao longo do fluxo.",steps:["Selecionar uma família de produtos e observar o fluxo no local.","Medir processamento, espera, inventário e fluxo de informações.","Desenhar o estado atual e calcular lead time e tempo de processamento.","Identificar desperdícios e propor um estado futuro sujeito a teste."],output:"VSM atual com linha do tempo, gargalos e oportunidades; valores devem vir de medições reais.",source:"https://www.lean.org/lexicon-terms/value-stream-mapping/"}
    ]
  },
  {
    sector: "Distribuição e logística · centro de distribuição · Estados Unidos",
    context: "Um centro de distribuição investigou avarias e instabilidade de embalagens durante a movimentação e o transporte.",
    intervention: "A equipe aplicou resolução sistemática de problemas com dados, Pareto, fluxogramas e diagrama de causa e efeito, testando contramedidas.",
    result: "O relato da ASQ descreve redução aproximada de 95% das embalagens inclinadas após alteração no processo de envolvimento. A economia agregada do programa não deve ser atribuída a uma única iniciativa.",
    source: "https://asq.org/quality-resources/articles/case-studies/systematic-problem-solving-a-cornerstone-for-quality?id=d4173d9331044f9c9bb31de206e647f1",
    sourceLabel: "ASQ — estudo de caso do centro de distribuição",
    caveat: "A investigação e os testes de contramedidas são documentados. A matriz de priorização e o business case abaixo são modelos didáticos do EVOLVE, não planilhas originais da empresa.",
    methods: [
      {name:"Matriz impacto × esforço",purpose:"Triar oportunidades sob restrições de recursos.",steps:["Listar alternativas: ajustar embalagem, reforçar inspeção, automatizar equipamento.","Definir impacto e esforço em escala comparável com justificativas.","Classificar ganhos rápidos, projetos estratégicos e iniciativas a reavaliar.","Verificar riscos, dependências e qualidade das estimativas antes da decisão."],output:"Matriz com critérios, hipóteses, responsáveis e prioridade preliminar.",source:"https://www.atlassian.com/software/jira/product-discovery/resources/handbook/prioritization"},
      {name:"Análise de causa-raiz",purpose:"Distinguir sintomas, hipóteses e mecanismos demonstrados.",steps:["Definir o problema com taxa, período e amostra de avarias.","Estratificar ocorrências e usar Pareto e diagrama de causa e efeito.","Testar hipóteses sobre embalagem, manuseio, transporte e equipamento.","Medir antes e depois da contramedida; registrar falhas e efeitos não previstos."],output:"Árvore de hipóteses, evidências e causas validadas ou pendentes.",source:"https://asq.org/quality-resources/root-cause-analysis"},
      {name:"Business case preliminar",purpose:"Justificar economicamente uma alternativa antes de investir.",steps:["Estabelecer baseline de perdas, volume e custos com fonte e período.","Estimar investimento, custos recorrentes e redução plausível das perdas.","Comparar cenários conservador, base e otimista e calcular payback simples.","Documentar riscos, alternativas, dependências e aprovação humana."],output:"Ficha de viabilidade com premissas, cenários e decisão condicionada.",source:"https://www.gov.uk/government/publications/guidance-on-developing-business-cases"}
    ]
  }
];
const fallback:Record<StageSlug,string>={assess:"",execute:"Exemplo didático: descrever fluxo futuro, responsáveis, piloto e critérios de aceite.",monitor:"Exemplo didático: definir indicadores, fontes, baseline, frequência e validação de resultados.",optimize:"Exemplo didático: testar hipótese, medir resultados e decidir sobre padronização ou expansão."};
export function MethodologyExamples({stage,deliverable,index}:{stage:StageSlug;deliverable:Deliverable;index:number}){
 const [expanded,setExpanded]=useState(false);
 const [openMethod,setOpenMethod]=useState<number|null>(null);
 const example=stage==="assess"?cases[index]:undefined;
 return <div className="mt-5 rounded-xl border border-teal-400/20 bg-teal-950/20 p-4 text-sm">
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center justify-between gap-3 text-left font-semibold text-teal-300">
   <span>{example?"Explorar caso real e modelos das técnicas":"Ver exemplo de aplicação"}</span><span aria-hidden="true">{expanded?"−":"+"}</span>
  </button>
  {expanded&&<div className="mt-4 space-y-4">
   {example?<><div className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
     <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Caso real anonimizado · {example.sector}</p>
     <h4 className="mt-3 font-semibold text-white">Desafio e entrega</h4>
     <p className="mt-2 text-slate-300"><strong>Contexto:</strong> {example.context}</p>
     <p className="mt-2 text-slate-300"><strong>Trabalho realizado:</strong> {example.intervention}</p>
     <p className="mt-2 text-slate-300"><strong>Resultado documentado:</strong> {example.result}</p>
     <a href={example.source} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block break-words font-semibold text-teal-300 underline underline-offset-4">Consultar fonte original — {example.sourceLabel} ↗</a>
   </div>
   <div className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-xs text-amber-100"><strong>Limite da evidência:</strong> {example.caveat}</div>
   <div><h4 className="font-semibold text-white">Como aplicar as técnicas e metodologias</h4><p className="mt-1 text-xs text-slate-400">Modelos operacionais ilustrativos, não documentos originais da organização. Selecione apenas as técnicas pertinentes ao objetivo.</p>
    <div className="mt-3 space-y-2">{example.methods.map((method,i)=><div key={method.name} className="rounded-lg border border-white/10 bg-slate-950/20">
      <button type="button" aria-expanded={openMethod===i} onClick={()=>setOpenMethod(v=>v===i?null:i)} className="flex w-full items-center justify-between gap-2 p-3 text-left font-semibold text-teal-200"><span>{method.name}</span><span aria-hidden="true">{openMethod===i?"−":"+"}</span></button>
      {openMethod===i&&<div className="space-y-3 border-t border-white/10 p-3 text-slate-300"><p>{method.purpose}</p><ol className="list-decimal space-y-2 pl-5">{method.steps.map(step=><li key={step}>{step}</li>)}</ol><p><strong>Entregável-modelo:</strong> {method.output}</p><a className="inline-block break-words text-teal-300 underline underline-offset-4" href={method.source} target="_blank" rel="noopener noreferrer">Fonte metodológica ↗</a></div>}
     </div>)}</div>
   </div>
   <p className="border-t border-white/10 pt-3 text-xs text-slate-400">O EVOLVE deve registrar origem, evidência, hipótese, incerteza e revisão humana. Os casos estão anonimizados na apresentação; a referência pública permite verificar a organização original.</p>
   </>:<p className="text-slate-300">{fallback[stage]} As técnicas são selecionadas conforme o contexto, e resultados simulados não representam clientes reais.</p>}
  </div>}
 </div>;
}
