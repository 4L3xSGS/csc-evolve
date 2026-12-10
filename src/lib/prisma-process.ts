export const PRISMA_VERSION = "PRISMA v0.3 · Pilar Processos";
export const PRISMA_LEVELS = ["0", "1", "2", "3", "4", "5", "6", "NE", "NA"] as const;
type Level = typeof PRISMA_LEVELS[number];
export const PRISMA_DIMENSIONS = [
  { id: "D1", label: "Direção e resultados", criteria: [
    { id: "P01", label: "Propósito e contribuição" },
    { id: "P02", label: "Meta e janela de avaliação" },
    { id: "P03", label: "Uso de indicadores nas decisões" },
  ] },
  { id: "D2", label: "Governança e responsabilidades", criteria: [
    { id: "P04", label: "Dono e alçadas ponta a ponta" },
    { id: "P05", label: "Papéis e passagem de trabalho" },
    { id: "P06", label: "Ritos, decisões e pendências" },
  ] },
  { id: "D3", label: "Arquitetura e padrões do fluxo", criteria: [
    { id: "P07", label: "Mapa ponta a ponta" },
    { id: "P08", label: "Decomposição útil" },
    { id: "P09", label: "Padrão, exceções e retomada" },
  ] },
  { id: "D4", label: "Melhoria e adaptação", criteria: [
    { id: "P10", label: "Oportunidades com causa e evidência" },
    { id: "P11", label: "Mudança testada e aprovada" },
    { id: "P12", label: "Efeito e aprendizado incorporados" },
  ] },
] as const;

export type PrismaCriterionId = typeof PRISMA_DIMENSIONS[number]["criteria"][number]["id"];
export type PrismaDraft = Partial<Record<PrismaCriterionId, { level: string; reference: string }>>;
export type PrismaAssessment = {
  processId: string;
  scope: string;
  completedAt: string;
  version: typeof PRISMA_VERSION;
  answers: Record<PrismaCriterionId, { level: Level; reference: string }>;
};

/** Pilot policy: every P01–P12 criterion is mandatory unless NA was reviewed. */
export function completePrismaAssessment(input: {
  processId: string; scope: string; answers: PrismaDraft; reviewedNA: boolean; completedAt: string;
}): { assessment: PrismaAssessment } | { error: string } {
  const scope = input.scope.trim();
  if (!input.processId || !scope || scope.length > 160) return { error: "Identifique o processo e o recorte avaliado." };
  const answers = {} as PrismaAssessment["answers"];
  for (const { criteria } of PRISMA_DIMENSIONS) {
    for (const { id } of criteria) {
      const item = input.answers[id];
      if (!item || !PRISMA_LEVELS.some(level => level === item.level)) return { error: `Informe a nota ou a situação do critério ${id}.` };
      const level = item.level as Level;
      const reference = item.reference.trim();
      if (reference.length > 240) return { error: `Use até 240 caracteres para a referência de ${id}.` };
      if (level !== "NE" && !reference) return { error: `Informe a evidência ou justificativa de ${id}.` };
      if (level === "NA" && !input.reviewedNA) return { error: "Confirme a revisão das justificativas dos critérios NA." };
      answers[id] = { level, reference };
    }
  }
  return { assessment: { processId: input.processId, scope, answers, completedAt: input.completedAt, version: PRISMA_VERSION } };
}

export function prismaDimensionResults(assessment: PrismaAssessment) {
  return PRISMA_DIMENSIONS.map(({ id, label, criteria }) => {
    const levels = criteria.map(criterion => assessment.answers[criterion.id].level);
    const scores = levels.filter(level => level !== "NE" && level !== "NA").map(Number);
    const pending = levels.includes("NE");
    return {
      id, label, criteria,
      score: !pending && scores.length ? Math.min(...scores) : null,
      status: pending ? "NE" : scores.length ? "classificado" : "NA",
    } as const;
  });
}
