"use client";
import { useState } from "react";
import type { StageSlug, Deliverable } from "@/lib/evolve";

type Method = { name: string; purpose: string; steps: string[]; output: string; source: string };
type Case = { referenceType?: "case" | "method"; sector: string; context: string; intervention: string; result: string; source: string; sourceLabel: string; caveat: string; methods: Method[] };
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
      {name:"Entrevistas estruturadas",purpose:"Captar percepções comparáveis de gestores e executores.",steps:["Definir escopo, perfis e perguntas comuns.","Perguntar: quem é dono do processo? Quais indicadores são acompanhados? Como se tratam exceções?","Registrar resposta, entrevistado, data, divergências e documentos citados.","Confrontar relatos entre áreas antes de formular conclusões."],output:"Roteiro respondido, divergências e solicitações de comprovação.",source:"https://www.gao.gov/assets/a76793.html"},
      {name:"Modelo de maturidade",purpose:"Avaliar capacidades por critérios observáveis.",steps:["Selecionar dimensões adequadas ao objetivo (ex.: governança, execução, dados).","Definir âncoras descritivas e evidências exigidas por nível.","Comparar práticas observadas com os critérios, sem usar apenas média de opiniões.","Registrar nível proposto, confiança, lacunas e validação humana."],output:"Matriz por dimensão com nível justificado e lacunas; escala EVOLVE ilustrativa, não certificação PEMM.",source:"https://hbr.org/2007/04/the-process-audit"},
      {name:"Análise de evidências",purpose:"Verificar se as práticas declaradas ocorrem de fato.",steps:["Solicitar política, procedimentos, atas, indicadores e logs.","Associar cada evidência ao critério e à fonte original.","Confrontar entrevista, documentos e registros operacionais.","Marcar comprovado, parcial ou não comprovado; solicitar complementação."],output:"Inventário rastreável de evidências e parecer de suficiência.",source:"https://www.gao.gov/assets/a76793.html"}
    ]
  },
  {
    sector: "Dispositivos médicos · manufatura · Estados Unidos",
    context: "Uma fabricante de dispositivos médicos precisava compreender fluxos de produção e reduzir tempos de atravessamento.",
    intervention: "Gestores receberam formação em Value Stream Mapping e mapearam famílias de produtos e oportunidades de melhoria no fluxo.",
    result: "O relato do Lean Enterprise Institute registra redução do lead time total de produção, incluindo fornecedores, de 253 para 129 dias entre 2000 e 2003. O resultado decorre do programa Lean mais amplo, não exclusivamente do VSM.",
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

const executeCases: Case[] = [
  {
    sector:"Saúde hospitalar · Estados Unidos",
    context:"Um centro médico identificou transferências entre equipes e esperas na admissão de pacientes.",
    intervention:"Utilizou o Virginia Mason Production System, eventos de melhoria e desenho de um centro centralizado de admissões para simplificar a jornada.",
    result:"A instituição documenta a criação de um centro de admissões, com redução de esperas e transferências entre equipes, sem publicar percentual específico para esse caso.",
    source:"https://www.vmfh.org/about-vmfh/research-care-quality/virginia-mason-production-system/vmps-success-stories",
    sourceLabel:"Instituição hospitalar — histórias de melhoria VMPS",
    caveat:"O caso de melhoria do fluxo é documentado; BPMN, RACI e blueprint abaixo são modelos pedagógicos reconstruídos, não artefatos internos publicados.",
    methods:[
      {name:"BPMN",purpose:"Representar o fluxo futuro, decisões e exceções.",steps:["Evento inicial: paciente chega; final: paciente encaminhado.","Definir raias para recepção, admissão e equipe clínica.","Modelar registro → conferência → gateway documentação completa? → encaminhamento ou correção.","Validar regras e exceções com equipes; versionar o desenho TO-BE."],output:"Modelo TO-BE com tarefas, responsáveis, gateways e controles.",source:"https://www.omg.org/spec/BPMN/2.0.2"},
      {name:"RACI",purpose:"Definir responsabilidade operacional e decisória.",steps:["Listar atividades: registrar chegada, validar documentação, definir encaminhamento.","Atribuir R (executa), A (responde), C (consultado) e I (informado) por atividade.","Exemplo ilustrativo: conferência — central de admissões R/A, recepção C, clínica I.","Resolver lacunas e sobreposições com responsáveis antes da aprovação."],output:"Matriz RACI com um accountable claro por atividade.",source:"https://www.atlassian.com/work-management/project-management/raci-chart"},
      {name:"Design de serviços",purpose:"Projetar experiência do paciente e operação de suporte.",steps:["Mapear jornada: chegada, registro, espera e atendimento.","Separar ações visíveis (acolhimento) e bastidores (cadastro e preparação clínica).","Identificar pontos de contato, emoções, filas e falhas.","Prototipar mudanças e validar a experiência com usuários e equipes."],output:"Service blueprint TO-BE com frontstage, backstage e pontos de contato.",source:"https://www.ideo.com/case-study/a-hospital-centered-on-the-patient-experience"}
    ]
  },
  {
    sector:"Serviços financeiros e bancários · Singapura",
    context:"Uma instituição financeira conduziu transformação digital plurianual, coordenando modernização de sistemas, resiliência e novas capacidades tecnológicas.",
    intervention:"Estruturou programas de modernização e desenvolvimento de capacidades, incluindo iniciativa tecnológica plurianual e acompanhamento de resultados.",
    result:"O relatório institucional de 2025 descreve redução de 25% no tempo de implantação de código na plataforma de dados e automação de mais de 85% dos testes de regressão; não atribuir esses resultados a um único roadmap.",
    source:"https://www.dbs.com/annualreports/2025/cio-statement.html",
    sourceLabel:"Relatório anual — declaração do CIO",
    caveat:"O programa e indicadores são públicos; roadmap detalhado, matriz de riscos e WSJF abaixo são exemplos do EVOLVE, não documentos internos do banco.",
    methods:[
      {name:"Roadmap de implementação",purpose:"Sequenciar iniciativas, entregas e dependências.",steps:["Onda 1: estabilizar dados e governança; marco: baseline validada.","Onda 2: piloto tecnológico; marco: critérios de aceite atendidos.","Onda 3: expansão gradual; marco: operação e suporte preparados.","Para cada marco registrar dono, datas, dependências e evidências de conclusão."],output:"Roadmap por ondas com marcos, responsáveis e dependências.",source:"https://www.dbs.com/annualreports/2025/cio-statement.html"},
      {name:"Gestão de riscos",purpose:"Antecipar eventos que podem comprometer resultados.",steps:["Identificar riscos de integração, qualidade de dados, segurança e adoção.","Classificar probabilidade, impacto, responsável e gatilhos.","Definir prevenção, contingência e risco residual.","Reavaliar riscos em cada gate de decisão e registrar aceite humano."],output:"Registro de riscos e plano de respostas rastreável.",source:"https://www.iso.org/iso-31000-risk-management.html"},
      {name:"Priorização por valor",purpose:"Ordenar iniciativas conforme custo do atraso e capacidade.",steps:["Estimar valor, urgência, redução de risco e tamanho relativo.","Exemplo didático: iniciativa A (8+8+5)/3 = 7; B (5+5+3)/2 = 6,5.","Classificar com WSJF quando as estimativas forem comparáveis.","Verificar dependências, obrigações e restrições antes de confirmar sequência."],output:"Ranking fundamentado, premissas e decisões de priorização.",source:"https://scaledagileframework.com/wsjf/"}
    ]
  },
  {
    referenceType:"method",
    sector:"Serviços públicos digitais · Reino Unido",
    context:"Referência institucional de padrões para projetar, construir e avaliar serviços digitais com foco nas necessidades dos usuários. Não é um caso empresarial individual de automação.",
    intervention:"O Service Standard e o Service Manual orientam pesquisa com usuários, desenho iterativo, integração de equipes e avaliação antes da operação.",
    result:"A organização publica padrões, orientações e critérios de avaliação; não se trata de um único projeto de automação com ganhos financeiros atribuíveis.",
    source:"https://www.gov.uk/service-manual/service-standard",
    sourceLabel:"Manual e padrão de serviços digitais do governo",
    caveat:"As práticas e padrões são reais; requisitos, histórias e cenários a seguir são reconstruções do caso fictício NextDrop e não artefatos de um serviço público específico.",
    methods:[
      {name:"Mapeamento de requisitos",purpose:"Converter problemas e regras em especificações verificáveis.",steps:["RF-01: importar pedidos elegíveis; RF-02: sugerir agrupamento de rotas.","RF-03: exigir aprovação do supervisor antes da liberação.","RNF-01: controlar autorização; RNF-02: manter trilha de auditoria.","Registrar origem, regras, integrações, exceções e validação com usuários."],output:"Catálogo de requisitos funcionais, não funcionais e matriz de rastreabilidade.",source:"https://www.ireb.org/en/cpre/foundation/"},
      {name:"User stories",purpose:"Expressar necessidades do ponto de vista do usuário.",steps:["Identificar perfil: supervisor de expedição.","Escrever: Como supervisor, quero revisar a rota sugerida para reduzir planejamento manual sem perder controle.","Dividir a história em capacidades testáveis e explicitar dependências.","Refinar com usuários e vincular à regra e ao requisito correspondente."],output:"História US-001 com valor, prioridade, dependências e requisitos associados.",source:"https://www.atlassian.com/agile/project-management/user-stories"},
      {name:"Critérios de aceite",purpose:"Definir comportamento verificável para homologação.",steps:["Dado que existe proposta pendente e supervisor autorizado, quando aprovar a versão atual, então registrar decisão e auditoria.","Dado que a proposta mudou de versão, quando tentar aprovar versão antiga, então impedir alteração.","Dado que o usuário não tem permissão, quando solicitar aprovação, então negar sem alterar estado.","Implementar testes automatizados e revisar evidências antes da aprovação."],output:"Cenários Gherkin positivos, negativos e de concorrência.",source:"https://cucumber.io/docs/gherkin/reference/"}
    ]
  }
];

const fallback:Record<StageSlug,string>={assess:"",execute:"Exemplo didático: descrever fluxo futuro, responsáveis, piloto e critérios de aceite.",monitor:"Exemplo didático: definir indicadores, fontes, baseline, frequência e validação de resultados.",optimize:"Exemplo didático: testar hipótese, medir resultados e decidir sobre padronização ou expansão."};
export function MethodologyExamples({stage,deliverable,index}:{stage:StageSlug;deliverable:Deliverable;index:number}){
 const [expanded,setExpanded]=useState(false);
 const [openMethod,setOpenMethod]=useState<number|null>(null);
 const example=stage==="assess"?cases[index]:stage==="execute"?executeCases[index]:undefined;
 const isMethodReference=example?.referenceType==="method";
 return <div className="mt-5 rounded-xl border border-teal-400/20 bg-teal-950/20 p-4 text-sm">
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center justify-between gap-3 text-left font-semibold text-teal-300">
   <span>{example?"Explorar referência, fontes e modelos das técnicas":"Ver exemplo de aplicação"}</span><span aria-hidden="true">{expanded?"−":"+"}</span>
  </button>
  {expanded&&<div className="mt-4 space-y-4">
   {example?<><div className="rounded-xl border border-white/10 bg-slate-950/30 p-4">
     <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">{isMethodReference?"Referência metodológica institucional":"Caso empresarial documentado"} · {example.sector}</p>
     <h4 className="mt-3 font-semibold text-white">{isMethodReference?"Abordagem e aplicação":"Desafio e entrega"}</h4>
     <p className="mt-2 text-slate-300"><strong>Contexto:</strong> {example.context}</p>
     <p className="mt-2 text-slate-300"><strong>Trabalho realizado:</strong> {example.intervention}</p>
     <p className="mt-2 text-slate-300"><strong>{isMethodReference?"Escopo da referência:":"Resultado documentado:"}</strong> {example.result}</p>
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
