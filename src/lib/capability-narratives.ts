import type { StageSlug } from "@/lib/evolve";

export type CapabilityNarrative = {
  challenge: string;
  question: string;
  method: string[];
  evidence: string[];
  value: string;
  caution: string;
};

export const capabilityNarratives: Record<StageSlug, CapabilityNarrative> = {
  assess: {
    challenge: "Quando cada área conhece apenas uma parte do fluxo, gargalos e custos ficam invisíveis. Automatizar sem entender o processo pode apenas deslocar o problema.",
    question: "Onde transformar primeiro — e qual valor essa decisão pode produzir?",
    method: ["Evaluate: estabelecer a realidade operacional e uma baseline rastreável.", "Value: priorizar oportunidades por impacto, esforço, risco e viabilidade."],
    evidence: ["Mapas AS-IS, interfaces e exceções documentadas.", "Indicadores com fonte, responsável e lacunas de dados explícitas.", "Hipóteses de benefício, premissas e prioridades registradas."],
    value: "Uma carteira de transformação que começa por evidências e decisões justificáveis, não pela tecnologia disponível.",
    caution: "Benchmarks exigem fonte e comparabilidade; referências externas não são metas automáticas."
  },
  execute: {
    challenge: "Projetos desconectados e automações locais podem acelerar tarefas sem melhorar o serviço ponta a ponta.",
    question: "Como transformar o desenho futuro em uma operação coordenada e controlável?",
    method: ["Orchestrate: redesenhar fluxos, responsabilidades, integrações e regras de decisão.", "Conectar iniciativas, pessoas e tecnologia respeitando sistemas de registro e alçadas."],
    evidence: ["Desenho TO-BE com responsáveis, controles e exceções.", "Plano de transformação, dependências e critérios de aceite.", "Especificações de integrações e automações sujeitas a validação."],
    value: "Uma arquitetura executável que reduz a fragmentação e prepara a operação para ganhos mensuráveis.",
    caution: "O uso de agentes de IA é uma capacidade prevista; autonomia exige limites, aprovação e supervisão."
  },
  monitor: {
    challenge: "Sem uma linha de base e indicadores confiáveis, atividades concluídas podem ser confundidas com benefícios realizados.",
    question: "O que efetivamente mudou no serviço, nos controles e no valor entregue?",
    method: ["Learn: transformar desvios e exceções em evidências de aprendizado.", "Validate: comparar resultados à baseline e verificar valor e controles."],
    evidence: ["KPIs, SLAs e tendências com definições e fontes verificáveis.", "Comparação entre benefícios esperados e realizados.", "Registros de desvios, riscos e decisões de validação."],
    value: "Visibilidade para agir e evidências para distinguir progresso operacional de captura real de valor.",
    caution: "Horas liberadas representam capacidade potencial; economia financeira depende de mecanismo comprovável de captura."
  },
  optimize: {
    challenge: "Melhorias pontuais perdem força quando não existe um mecanismo para aprender, testar e ampliar com responsabilidade.",
    question: "Quais mudanças merecem ser mantidas, corrigidas, interrompidas ou escaladas?",
    method: ["Learn: identificar hipóteses a partir da operação.", "Validate: testar resultados, riscos e custos de sustentação.", "Expand: replicar soluções comprovadas e retornar a Evaluate."],
    evidence: ["Hipóteses e experimentos com critérios de aceitação.", "Resultados comparados à baseline e controles avaliados.", "Decisões de expansão e diferenças locais documentadas."],
    value: "Uma operação capaz de evoluir continuamente sem trocar segurança por velocidade.",
    caution: "Os patamares Automatizado, Inteligente e Autônomo podem coexistir; mais IA não significa, por si só, mais maturidade."
  }
};
