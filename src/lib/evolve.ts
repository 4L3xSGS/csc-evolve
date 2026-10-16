export type StageSlug = "assess" | "execute" | "monitor" | "optimize";
export type Deliverable = { title: string; purpose: string; techniques: string[] };
export type Stage = { slug: StageSlug; number: string; name: string; headline: string; description: string; outcome: string; deliverables: Deliverable[] };
export const stages: Stage[] = [
{ slug:"assess", number:"01", name:"Assess", headline:"Descubra o que realmente impede sua operação de avançar.", description:"Enxergue além dos sintomas: identifique gargalos, exceções, riscos, maturidade e oportunidades de valor. Construa uma baseline confiável para decidir onde transformar primeiro — e por quê.", outcome:"Uma agenda de transformação priorizada, com evidências, hipóteses de benefício e critérios de decisão.", deliverables:[
{title:"Diagnóstico de maturidade",purpose:"Avaliar capacidades, governança, tecnologia, dados e execução dos processos.",techniques:["Entrevistas estruturadas","Modelo de maturidade","Análise de evidências"]},
{title:"Mapa AS-IS e jornada",purpose:"Evidenciar atividades, interfaces, gargalos e experiência dos envolvidos.",techniques:["BPMN","SIPOC","Value Stream Mapping"]},
{title:"Backlog de oportunidades",purpose:"Priorizar melhorias com base em impacto, esforço, risco e valor.",techniques:["Matriz impacto × esforço","Análise de causa-raiz","Business case preliminar"]}]},
{ slug:"execute", number:"02", name:"Execute", headline:"Transforme oportunidades em uma operação desenhada para funcionar.", description:"Redesenhe processos ponta a ponta e conecte pessoas, sistemas, automações e iniciativas com responsabilidades e controles claros. A IA pode apoiar a execução onde houver segurança e justificativa de valor.", outcome:"Fluxos futuros, iniciativas e critérios de execução preparados para validação.", deliverables:[
{title:"Desenho TO-BE",purpose:"Definir fluxos futuros, controles e responsabilidades.",techniques:["BPMN","RACI","Design de serviços"]},
{title:"Plano de transformação",purpose:"Organizar iniciativas, responsáveis, marcos e dependências.",techniques:["Roadmap de implementação","Gestão de riscos","Priorização por valor"]},
{title:"Especificação de automações",purpose:"Detalhar regras, integrações e requisitos para execução tecnológica.",techniques:["Mapeamento de requisitos","User stories","Critérios de aceite"]}]},
{ slug:"monitor", number:"03", name:"Monitor", headline:"Não basta transformar. É preciso demonstrar o que mudou.", description:"Acompanhe desempenho, SLAs, gargalos, exceções e benefícios com indicadores rastreáveis. Separe visibilidade operacional da validação dos ganhos efetivamente realizados.", outcome:"Evidências consistentes para decisões de desempenho, controle e captura de valor.", deliverables:[
{title:"Modelo de indicadores",purpose:"Definir KPIs, metas, periodicidade e responsáveis.",techniques:["Árvore de indicadores","Definição de baseline","Matriz de métricas"]},
{title:"Painel de performance",purpose:"Consolidar informações para acompanhamento e tomada de decisão.",techniques:["Design de dashboards","Análise de tendências","Gestão visual"]},
{title:"Gestão de benefícios",purpose:"Acompanhar ganhos realizados, riscos e desvios de resultado.",techniques:["Benefit tracking","Análise de variação","Rituais de performance"]}]},
{ slug:"optimize", number:"04", name:"Optimize", headline:"Faça o aprendizado de hoje gerar a próxima evolução.", description:"Transforme desvios e resultados em hipóteses, experimentos e decisões de melhoria. Amplie somente o que foi validado, respeitando governança, contexto local e limites de autonomia.", outcome:"Melhorias deliberadas, testadas e prontas para expansão responsável.", deliverables:[
{title:"Ciclo de melhoria contínua",purpose:"Revisar resultados e sustentar o aperfeiçoamento da operação.",techniques:["PDCA","Kaizen","Análise de causa-raiz"]},
{title:"Oportunidades de inteligência",purpose:"Identificar aplicações de análises avançadas e IA com supervisão.",techniques:["Análise exploratória","Avaliação de casos de uso","Governança de IA"]},
{title:"Plano de expansão",purpose:"Replicar capacidades e resultados em novos processos ou unidades.",techniques:["Modelo de replicabilidade","Gestão da mudança","Plano de escala"]}]}
];
export function getStage(slug:string){return stages.find(s=>s.slug===slug);}
