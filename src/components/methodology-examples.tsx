"use client";
import { useState } from "react";
import type { StageSlug, Deliverable } from "@/lib/evolve";

type Example={company:string;sector:string;product:string;context:string;relevance:string;outcome:string;source:string;caveat:string};
const productExamples:Record<StageSlug,Example[]>={
 assess:[
  {company:"Denver Health",sector:"Saúde pública · EUA",product:"Diagnóstico de maturidade e oportunidades",context:"O Denver Health adotou uma abordagem Lean de melhoria contínua, identificando desperdícios e oportunidades em processos assistenciais e administrativos.",relevance:"O caso demonstra a importância de avaliar a capacidade de melhoria, estabelecer evidências e orientar a transformação por prioridades.",outcome:"US$ 158 milhões em benefícios financeiros acumulados desde agosto de 2006, conforme relato das National Academies.",source:"https://www.nationalacademies.org/read/13444/chapter/18",caveat:"Resultado agregado do programa Lean, não de um diagnóstico isolado."},
  {company:"Virginia Mason",sector:"Saúde · EUA",product:"Mapeamento do processo atual",context:"O Virginia Mason redesenhou fluxos assistenciais por meio do Virginia Mason Production System, inspirado no sistema Toyota.",relevance:"O caso é referência para identificar esperas, transferências e atividades sem valor antes de desenhar um fluxo futuro.",outcome:"Na clínica de mama, o tempo entre o primeiro contato e o diagnóstico caiu de 21 para 3 dias.",source:"https://www.govinfo.gov/content/pkg/CHRG-112shrg87752/pdf/CHRG-112shrg87752.pdf",caveat:"Resultado do programa de redesenho; a fonte não atribui o ganho exclusivamente a BPMN ou SIPOC."},
  {company:"UPS",sector:"Logística · EUA",product:"Priorização de oportunidades",context:"A UPS desenvolveu o sistema ORION para otimizar rotas de entregas, concentrando esforços em um problema operacional de alto impacto.",relevance:"O exemplo mostra como comparar oportunidades por impacto operacional, viabilidade e valor antes de compor o portfólio de melhorias.",outcome:"A FHWA relata redução de 100 milhões de milhas anuais; a UPS estimava economia de 10 milhões de galões de combustível por ano.",source:"https://ops.fhwa.dot.gov/publications/fhwahop19015/2018summary24.htm",caveat:"Resultados do ORION, não de uma matriz impacto × esforço especificamente documentada."}
 ],
 execute:[
  {company:"Virginia Mason",sector:"Saúde · EUA",product:"Desenho do processo futuro",context:"O Virginia Mason aplicou Lean e redesenho de fluxo para transformar o atendimento e eliminar desperdícios.",relevance:"A referência evidencia a importância de definir um TO-BE com fluxo, pontos de controle, responsabilidades e segurança.",outcome:"O tempo de comunicação de resultados laboratoriais aos pacientes caiu mais de 85%.",source:"https://www.govinfo.gov/content/pkg/CHRG-112shrg87752/pdf/CHRG-112shrg87752.pdf",caveat:"Indicador associado ao programa VMPS, não a um diagrama isolado."},
  {company:"DBS Bank",sector:"Serviços financeiros · Singapura",product:"Planejamento da implantação",context:"O DBS conduziu uma transformação digital de longo prazo, combinando mudanças de processos, tecnologia e acompanhamento econômico.",relevance:"O caso ajuda a estruturar iniciativas, ondas de implantação e critérios de valor antes de escalar mudanças.",outcome:"Em 2023, clientes digitais geraram em média três vezes a receita dos clientes tradicionais.",source:"https://www.dbs.com/annualreports/2023/cfo-statement.html",caveat:"Indicador do segmento digital; não é efeito isolado de um roadmap."},
  {company:"UPS",sector:"Logística · EUA",product:"Requisitos e automação",context:"A UPS implementou o ORION, uma solução de otimização de rotas baseada em dados de operação e navegação.",relevance:"A referência demonstra a necessidade de especificar entradas, regras, exceções e métricas de uma automação operacional.",outcome:"A FHWA registra 100 milhões de milhas anuais a menos nas rotas e economia anual de combustível estimada pela UPS.",source:"https://ops.fhwa.dot.gov/publications/fhwahop19015/2018summary24.htm",caveat:"Benefícios do sistema ORION; não há atribuição isolada a um documento de requisitos."}
 ],
 monitor:[
  {company:"UPS",sector:"Logística · EUA",product:"Definição de indicadores",context:"A UPS utilizou dados de distância, combustível e tempo para avaliar o desempenho da otimização de rotas.",relevance:"O caso exemplifica como definir métricas, fontes e periodicidade para acompanhar o resultado operacional.",outcome:"A FHWA informa redução de 100 milhões de milhas por ano como resultado associado ao ORION.",source:"https://ops.fhwa.dot.gov/publications/fhwahop19015/2018summary24.htm",caveat:"Métrica do programa, não prova da utilização de uma ficha de KPI específica."},
  {company:"DBS Bank",sector:"Serviços financeiros · Singapura",product:"Painéis e acompanhamento",context:"O DBS estruturou uma abordagem de captura de valor digital, distinguindo resultados de clientes digitais e tradicionais.",relevance:"A referência ajuda a desenhar painéis com indicadores econômicos e operacionais que suportam decisões.",outcome:"Em 2022, o índice custo/receita reportado foi 34% no segmento digital e 66% no tradicional.",source:"https://www.dbs.com/iwov-resources/images/investors/other-materials/2023/DBS%20Annual%20Report%202022.pdf",caveat:"Comparação de segmentos no relatório anual, não resultado atribuível a um dashboard."},
  {company:"Virginia Mason",sector:"Saúde · EUA",product:"Verificação de benefícios",context:"O Virginia Mason acompanhou indicadores de segurança e melhoria contínua em seu sistema de produção.",relevance:"O caso demonstra como distinguir resultado medido, período de referência e contribuição da iniciativa.",outcome:"De maio de 2005 a maio de 2015, as reclamações de responsabilidade profissional caíram 74%.",source:"https://www.virginiamasoninstitute.org/case-studies/embedding-a-system-to-protect-patient-safety",caveat:"Resultado reportado para o programa de segurança; não para uma técnica única de medição."}
 ],
 optimize:[
  {company:"Virginia Mason",sector:"Saúde · EUA",product:"Melhoria contínua",context:"O Virginia Mason adotou mecanismos de melhoria e segurança inspirados no Toyota Production System.",relevance:"O exemplo mostra a importância de testar, medir, aprender e ajustar processos antes de padronizar.",outcome:"Até setembro de 2020, mais de 120 mil alertas de segurança do paciente haviam sido registrados.",source:"https://www.vmfh.org/about-vmfh/research-care-quality/virginia-mason-production-system/vmps-success-stories",caveat:"Volume de alertas indica adoção do sistema, não redução automática de eventos adversos."},
  {company:"UPS",sector:"Logística · EUA",product:"Avaliação de oportunidades digitais",context:"O ORION da UPS usa análise de dados e algoritmos para aprimorar a roteirização.",relevance:"O caso ilustra como comparar uma solução analítica com alternativas operacionais e avaliar seu valor antes de ampliar.",outcome:"A FHWA relata redução anual de 100 milhões de milhas; a UPS estimava redução de 100 mil toneladas de CO₂ por ano.",source:"https://ops.fhwa.dot.gov/publications/fhwahop19015/2018summary24.htm",caveat:"Estimativa ambiental identificada como tal; não implica uso de IA generativa."},
  {company:"DBS Bank",sector:"Serviços financeiros · Singapura",product:"Escala e replicabilidade",context:"O DBS expandiu práticas de transformação digital e medição de valor em suas operações.",relevance:"A referência mostra como condicionar a expansão à adoção, aos resultados econômicos e à capacidade de execução.",outcome:"Em 2023, clientes digitais alcançaram 62% dos clientes dos negócios de consumo e PMEs em Singapura e Hong Kong.",source:"https://www.dbs.com/annualreports/2023/cfo-statement.html",caveat:"Resultado de adoção digital do segmento informado, não efeito isolado de um plano de escala."}
 ]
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
   <p className="text-xs font-semibold uppercase tracking-wide text-teal-200">Caso empresarial real · fonte documentada</p>
   <div className="rounded-lg border border-teal-400/20 bg-slate-900/30 p-3">
    <p className="text-base font-bold text-white">{example.company}</p>
    <p className="mt-1 text-xs text-slate-400">{example.sector}</p>
    <p className="mt-3 font-semibold text-slate-100">{example.product}</p>
    <p className="mt-2 text-slate-300"><strong>Desafio e atuação:</strong> {example.context}</p>
    <p className="mt-2 text-slate-300"><strong>Relação com este produto EVOLVE:</strong> {example.relevance}</p>
    <div className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-950/20 p-3">
     <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200">Resultado documentado</p>
     <p className="mt-1 font-medium text-slate-100">{example.outcome}</p>
    </div>
    <p className="mt-3 text-xs text-slate-400"><strong>Limite da atribuição:</strong> {example.caveat}</p>
    <a href={example.source} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-medium text-teal-300 underline underline-offset-2 hover:text-teal-200">Consultar fonte original ↗</a>
   </div>
   <div className="border-t border-white/10 pt-4"><strong className="text-slate-100">Exemplos das técnicas e metodologias</strong><div className="mt-3 space-y-3">{deliverable.techniques.map((technique,i)=><div key={technique+"-"+i} className="rounded-lg border border-white/10 p-3"><p className="font-medium text-teal-200">{technique}</p><p className="mt-1 text-slate-300">{techniqueExamples[technique]??"Exemplo ilustrativo a detalhar após validação da aplicação."}</p></div>)}</div></div>
   <p className="border-t border-white/10 pt-3 text-xs text-slate-400">As técnicas abaixo são exemplos didáticos de aplicação ao produto EVOLVE, não uma lista comprovada de ferramentas utilizadas pela empresa citada. A Inteligência Metodológica seleciona apenas o necessário para cada objetivo.</p>
  </div>}
 </div>;
}
