"use client";
import { useState } from "react";
import type { StageSlug, Deliverable } from "@/lib/evolve";

type Example={scenario:string;application:string;result:string};
const productExamples:Record<StageSlug,Example[]>={
 assess:[
 {scenario:"Operação fictícia NextDrop: SLA de entregas em 86%, abaixo da meta de 95%.",application:"Avaliar governança, disponibilidade de dados, padronização e gestão da operação em uma escala de 1 a 5.",result:"Diagnóstico demonstrativo: dados e roteirização exigem priorização."},
 {scenario:"NextDrop recebe volumes concentrados em determinados horários e planeja rotas manualmente.",application:"Desenhar o fluxo desde a chegada do pedido até a entrega, incluindo transferências e filas.",result:"Mapa AS-IS demonstrativo com gargalos na triagem e no planejamento."},
 {scenario:"NextDrop precisa decidir quais melhorias executar primeiro.",application:"Comparar roteirização, organização de turnos e controle de entrada por impacto, esforço e risco.",result:"Backlog demonstrativo com hipóteses de benefício e responsáveis."}],
 execute:[
 {scenario:"NextDrop quer reduzir atrasos de expedição.",application:"Projetar TO-BE com janelas de recebimento, roteirização assistida e validação do supervisor.",result:"Fluxo futuro proposto com pontos de controle."},
 {scenario:"A operação precisa implantar melhorias sem interromper as entregas.",application:"Planejar piloto, marcos, responsáveis, dependências e contingências.",result:"Roadmap demonstrativo por ondas de implantação."},
 {scenario:"Uma regra de distribuição de rotas será automatizada.",application:"Descrever entradas, regras, exceções, aprovação humana e critérios de aceite.",result:"Especificação demonstrativa pronta para avaliação técnica."}],
 monitor:[
 {scenario:"NextDrop pretende recuperar o SLA de 86% para 95%.",application:"Definir fórmula, fonte, frequência e responsável pelo indicador de entregas no prazo.",result:"Ficha demonstrativa de KPI com baseline e meta."},
 {scenario:"Gestores precisam enxergar atrasos por turno.",application:"Exibir SLA, volume, fila e tendências por período, com filtros e alertas.",result:"Protótipo de painel com dados ilustrativos."},
 {scenario:"Um piloto de roteirização precisa comprovar resultados.",application:"Comparar indicadores antes e depois, custos e efeitos não previstos.",result:"Registro demonstrativo de benefícios observados e pendentes de validação."}],
 optimize:[
 {scenario:"O SLA melhorou, mas ainda há atrasos recorrentes.",application:"Aplicar um ciclo de hipótese, teste, medição e ajuste.",result:"Plano de melhoria demonstrativo com decisão supervisionada."},
 {scenario:"NextDrop considera previsão de picos com IA.",application:"Avaliar qualidade de dados, impacto, custo, risco e necessidade de revisão humana.",result:"Caso de uso ilustrativo, sem ativação automática."},
 {scenario:"Um piloto mostrou resultado promissor em uma unidade.",application:"Definir pré-requisitos e critérios de replicação para outras unidades.",result:"Plano demonstrativo de expansão condicionado à validação."}]
};
const techniqueExamples:Record<string,string>={
 "Entrevistas estruturadas":"Entrevistar supervisores dos três turnos com o mesmo roteiro sobre filas, atrasos e exceções.",
 "Modelo de maturidade":"Pontuar dados, governança e execução de 1 a 5 usando critérios previamente definidos.",
 "Análise de evidências":"Confrontar registros de entregas, relatórios de turno e relatos para validar os gargalos.",
 "BPMN":"Representar tarefas, decisões, raias e exceções do processo atual ou futuro.",
 "SIPOC":"Relacionar fornecedores, entradas, processo, saídas e clientes da expedição.",
 "Value Stream Mapping":"Medir espera e processamento entre recebimento, separação e despacho.",
 "Matriz impacto × esforço":"Comparar roteirização assistida com reorganização de turnos antes de priorizar.",
 "Análise de causa-raiz":"Investigar por que as entregas atrasam usando 5 porquês e evidências de operação.",
 "Business case preliminar":"Estimar custo de implantação e potencial redução de atrasos, registrando premissas.",
 "RACI":"Definir quem executa, aprova, é consultado e informado na liberação de rotas.",
 "Design de serviços":"Desenhar a experiência do operador e do cliente durante uma entrega com exceção.",
 "Roadmap de implementação":"Separar piloto, avaliação e expansão em ondas com marcos de decisão.",
 "Gestão de riscos":"Registrar risco de indisponibilidade do sistema e plano manual de contingência.",
 "Priorização por valor":"Ordenar iniciativas por benefício esperado, custo, urgência e evidências disponíveis.",
 "Mapeamento de requisitos":"Definir quais dados de pedido, veículo e rota a solução precisa receber.",
 "User stories":"Como supervisor, quero revisar sugestões de rota antes de confirmar a expedição.",
 "Critérios de aceite":"A proposta de rota deve permitir rejeição justificada e registrar quem aprovou.",
 "Árvore de indicadores":"Relacionar SLA final com tempo de triagem, roteirização e taxa de reentrega.",
 "Definição de baseline":"Usar a taxa inicial ilustrativa de 86% como referência, com período e fonte definidos.",
 "Matriz de métricas":"Documentar KPI, fórmula, unidade, responsável, origem e periodicidade.",
 "Design de dashboards":"Organizar cartões de SLA, tendência diária e distribuição por turno.",
 "Análise de tendências":"Comparar a evolução semanal do SLA e identificar padrões por dia e turno.",
 "Gestão visual":"Sinalizar desvios em relação à meta de 95% sem esconder a variação histórica.",
 "Benefit tracking":"Registrar ganhos previstos, medidos e validados separadamente.",
 "Análise de variação":"Investigar diferenças entre o SLA previsto e o realizado após o piloto.",
 "Rituais de performance":"Revisar semanalmente indicadores, ações corretivas e responsáveis.",
 "PDCA":"Planejar ajuste de janelas, executar piloto, conferir SLA e padronizar ou revisar.",
 "Kaizen":"Testar pequena mudança na triagem sugerida pela equipe do turno.",
 "Análise exploratória":"Analisar distribuição horária de pedidos antes de propor um modelo preditivo.",
 "Avaliação de casos de uso":"Comparar previsão de picos com regras simples e justificar a opção escolhida.",
 "Governança de IA":"Exigir responsável, rastreabilidade, revisão humana e critérios de suspensão do modelo.",
 "Modelo de replicabilidade":"Verificar se outra unidade possui dados, equipe e processo comparáveis ao piloto.",
 "Gestão da mudança":"Preparar treinamento, comunicação e canal de dúvidas para os operadores.",
 "Plano de escala":"Definir critérios de entrada, suporte e monitoramento para cada nova unidade."
};
export function MethodologyExamples({stage,deliverable,index}:{stage:StageSlug;deliverable:Deliverable;index:number}){
 const [expanded,setExpanded]=useState(false);
 const example=productExamples[stage][index];
 return <div className="mt-5 rounded-xl border border-teal-400/20 bg-teal-950/20 p-4 text-sm">
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} className="flex w-full items-center justify-between gap-3 text-left font-semibold text-teal-300">
   <span>Ver exemplo de aplicação</span><span aria-hidden="true">{expanded?"−":"+"}</span>
  </button>
  {expanded&&<div className="mt-4 space-y-4">
   <p className="text-xs font-semibold uppercase tracking-wide text-amber-200">Modelo de teste · cenário fictício</p>
   <div><strong className="text-slate-100">Exemplo do produto</strong><p className="mt-1 text-slate-300">{example.scenario}</p><p className="mt-2 text-slate-300"><strong>Aplicação:</strong> {example.application}</p><p className="mt-2 text-slate-300"><strong>Resultado ilustrativo:</strong> {example.result}</p></div>
   <div className="border-t border-white/10 pt-4"><strong className="text-slate-100">Exemplos das técnicas e metodologias</strong><div className="mt-3 space-y-3">{deliverable.techniques.map((technique,i)=><div key={technique+"-"+i} className="rounded-lg border border-white/10 p-3"><p className="font-medium text-teal-200">{technique}</p><p className="mt-1 text-slate-300">{techniqueExamples[technique]??"Exemplo ilustrativo a detalhar após validação da aplicação."}</p></div>)}</div></div>
   <p className="border-t border-white/10 pt-3 text-xs text-slate-400">Exemplos demonstrativos para testar a funcionalidade. Substituir por casos reais documentados, com fonte, contexto e evidências validadas. A seleção de técnicas depende do objetivo e não implica aplicação obrigatória de todas elas.</p>
  </div>}
 </div>;
}
