# EVOLVE — Method Intelligence Engine (MIE)

Status: **proposta de especificação**, sem implementação operacional. Branch isolada; não altera o F1 nem a produção.

## Princípio inegociável
O agente seleciona a menor abordagem metodológica suficiente para o objetivo, conforme contexto, evidências, riscos, custo e restrições. **Nenhuma ferramenta é obrigatória por catálogo**. A decisão pode ser aplicar um método, combinar poucos métodos, solicitar informações ou recomendar nenhuma ferramenta formal. Obrigações legais, contratuais e de governança prevalecem.

## Contrato de entrada
- objective: objetivo e resultado mensurável desejado
- processContext: processo, setor, escopo, maturidade e stakeholders
- evidence: fontes, qualidade, atualidade e lacunas
- constraints: prazo, orçamento, recursos, privacidade e requisitos mandatórios
- risk: criticidade, impacto, reversibilidade
- approvals: papéis e limites de autonomia

## Fluxo de decisão
1. Validar objetivo e contexto; solicitar esclarecimento quando insuficientes.
2. Identificar tipo de necessidade: diagnóstico, desenho, execução, monitoramento ou melhoria.
3. Recuperar métodos do catálogo com pré-requisitos, limitações, custo e evidências necessárias.
4. Comparar alternativas, incluindo **não aplicar método formal**, usando critérios explícitos de adequação, esforço, risco e benefício esperado; não apresentar escore numérico como verdade objetiva.
5. Produzir recomendação explicável com métodos escolhidos, descartados, pressupostos, evidências, lacunas e condição de revisão.
6. Solicitar aprovação humana para decisões críticas, mudanças operacionais, publicação e execução de ações de impacto.
7. Monitorar resultados e reavaliar seleção quando surgirem novas evidências.

## Contrato de saída (proposto)
```json
{
  "objectiveId": "string",
  "decision": "recommend_method | combine_methods | no_formal_method | request_information",
  "selectedMethods": ["method-id"],
  "rationale": "string",
  "rejectedAlternatives": [{"methodId":"string","reason":"string"}],
  "evidenceRefs": ["evidence-id"],
  "assumptions": ["string"],
  "limitations": ["string"],
  "mandatoryRequirements": ["string"],
  "approvalRequired": true,
  "successMetrics": [{"metric":"string","baseline":null,"target":null}],
  "reassessmentTriggers": ["string"],
  "modelVersion": "string",
  "catalogVersion": "string"
}
```

## Catálogo inicial, não prescritivo
- 5 Porquês: hipóteses causais de baixa complexidade; não prova causalidade.
- Ishikawa: estruturação colaborativa de hipóteses.
- Pareto: priorização por frequência/impacto com dados consistentes.
- FMEA: análise preventiva de modos de falha e riscos.
- Árvore de falhas: combinações lógicas de eventos críticos.
- BPMN 2.0: modelagem quando a compreensão formal do fluxo agrega valor.
- GUT: priorização qualitativa com critérios calibrados.
- PDCA/Kaizen: ciclos de melhoria com medição.
- RACI: clarificação de papéis em processos com ambiguidade de responsabilidade.
- KPI/OKR: acompanhamento quando métricas e objetivos são pertinentes.

## Integração no ciclo EVOLVE
- Assess: seleção de técnicas de investigação e diagnóstico.
- Execute: seleção de modelagem, redesenho e gestão da mudança.
- Monitor: seleção de indicadores e controles proporcionais.
- Optimize: seleção de experimentos e métodos de melhoria.
- Governança transversal: autorização, evidências, versionamento e auditoria.

## Critérios de aceite futuros
- [ ] Casos de teste em que o agente escolhe um único método, combina métodos e recomenda nenhum.
- [ ] Casos de dados insuficientes retornam pedido de esclarecimento, sem diagnóstico inventado.
- [ ] Requisitos mandatórios nunca são descartados por otimização de esforço.
- [ ] Justificativas e alternativas rejeitadas são rastreáveis às evidências.
- [ ] Recomendações não executam ações críticas sem autorização.
- [ ] Saídas estruturadas validadas por esquema e testadas contra injeção de prompt em evidências.
- [ ] Reavaliação auditável após mudança de contexto ou desempenho.
- [ ] Integração somente após gates de persistência, segurança e CI do F1.

## Exemplo NextDrop
Objetivo: elevar SLA de 86% a 95%. O agente deve primeiro pedir/avaliar séries por etapa, turno e cliente. Pode recomendar Pareto para localizar concentração e BPMN apenas se a representação do fluxo ajudar. Não deve declarar causa raiz sem validação empírica nem aplicar todas as técnicas por padrão.
