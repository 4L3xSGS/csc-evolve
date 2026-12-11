/** Transcrição da seção A03 | Pilar Processos do Manual Mestre, rubrica v0.3. */
export const MODEL_VERSION = "0.3" as const;
export const CALCULATION_VERSION = "1.0-draft" as const;
export const PROCESS_CATALOG = [
  {
    "id": "D01",
    "legacyId": "D1",
    "name": "Direção e resultados",
    "criteria": [
      {
        "id": "P01",
        "name": "Propósito e contribuição",
        "evidence": "Vínculo entre entrega, destinatário e objetivo de negócio; ficha do processo e objetivo vigente.",
        "anchors": [
          "Contribuição ausente.",
          "Objetivo relatado em casos isolados.",
          "Equipe reconhece resultado e destinatário de forma consistente.",
          "Vínculo com objetivo vigente, justificativa e responsável validados.",
          "Regra identifica vínculos vencidos ou órfãos e notifica.",
          "Análise contextual sugere desalinhamentos com precisão avaliada.",
          "Encaminha automaticamente exceções elegíveis e verifica tratamento; objetivo continua aprovado por pessoa."
        ]
      },
      {
        "id": "P02",
        "name": "Meta e janela de avaliação",
        "evidence": "Meta com recorte, prazo e linha de base ou justificativa de sua ausência; ficha e registros de decisão.",
        "anchors": [
          "Não há meta.",
          "Há aspiração pontual.",
          "Meta recorrente, mas com recorte ou prazo incompleto.",
          "Linha de base ou ressalva, meta, prazo, recorte e responsável formalizados.",
          "Regra acompanha vencimentos e desvios no recorte definido.",
          "Projeção de desvio validada subsidia ação antecipada.",
          "Aciona resposta previamente aprovada e verifica o efeito; replanejamento da meta requer alçada humana."
        ]
      },
      {
        "id": "P03",
        "name": "Uso de indicadores nas decisões",
        "evidence": "O processo usa medidas para decidir; registros de reunião, decisão e acompanhamento.",
        "anchors": [
          "Sem acompanhamento.",
          "Consultas pontuais.",
          "Indicador consultado com regularidade.",
          "Desvios geram decisões com justificativa e acompanhamento.",
          "Alertas abrem registros e cobram retorno por regras.",
          "Análise validada recomenda prioridade ou hipótese de causa.",
          "Encaminha ou resolve desvios elegíveis e confirma resultado; demais vão para revisão."
        ]
      }
    ]
  },
  {
    "id": "D02",
    "legacyId": "D2",
    "name": "Governança e responsabilidades",
    "criteria": [
      {
        "id": "P04",
        "name": "Dono e alçadas ponta a ponta",
        "evidence": "Responsável efetivo e limites de decisão; registro de impasses e encaminhamentos.",
        "anchors": [
          "Não há responsável identificável.",
          "Alguém atua por iniciativa própria.",
          "Equipe reconhece a responsabilidade e o caminho habitual.",
          "Dono, alçadas e escalonamento definidos e demonstrados.",
          "Regras encaminham decisões conforme alçada e registram eventos.",
          "Sistema recomenda o encaminhamento conforme contexto, com avaliação de acertos.",
          "Encaminha casos autorizados, confirma o aceite da responsabilidade e escala exceções; dono permanece humano."
        ]
      },
      {
        "id": "P05",
        "name": "Papéis e passagem de trabalho",
        "evidence": "Quem entrega, recebe e confirma, com informação mínima; amostra de transferências.",
        "anchors": [
          "Passagem sem responsável identificável.",
          "Transferência improvisada.",
          "Casos semelhantes têm passagem previsível.",
          "Papéis, requisitos e confirmação definidos e aplicados.",
          "Sistema valida entradas, registra recebimento e encaminha falhas.",
          "Risco de devolução ou perda de contexto é previsto e avaliado.",
          "Recupera informações autorizadas ou reencaminha casos elegíveis, verificando a entrega."
        ]
      },
      {
        "id": "P06",
        "name": "Ritos, decisões e pendências",
        "evidence": "Revisões regulares na alçada certa, com acompanhamento; pauta, decisões, prazos e evidências.",
        "anchors": [
          "Sem revisão identificável.",
          "Revisão reativa e sem registro regular.",
          "Rito recorrente, com registro parcial.",
          "Cadência, alçadas, decisões e pendências acompanhadas.",
          "Regras disparam cobranças, revisões e escalonamento de pendências.",
          "Priorização das pautas usa dados e é revisada pela equipe.",
          "Encaminha pendências dentro das regras e verifica o desfecho sem substituir o fórum em decisões críticas."
        ]
      }
    ]
  },
  {
    "id": "D03",
    "legacyId": "D3",
    "name": "Arquitetura e padrões do fluxo",
    "criteria": [
      {
        "id": "P07",
        "name": "Mapa ponta a ponta",
        "evidence": "Limites, entradas, saídas e interfaces reais; mapa confrontado com casos.",
        "anchors": [
          "Limites não identificáveis.",
          "Parte do fluxo descrita isoladamente.",
          "Fluxo principal reconhecido em casos recorrentes.",
          "Mapa vigente validado, com fronteiras e interfaces relevantes.",
          "Regras confrontam eventos com o mapa e sinalizam desvios.",
          "Análise detecta padrões de desvio ou interface omitida, com validação.",
          "Encaminha divergências elegíveis e verifica sua resolução; mudança no mapa exige aprovação."
        ]
      },
      {
        "id": "P08",
        "name": "Decomposição útil",
        "evidence": "Processos e etapas organizados no detalhe necessário para decisão e execução; inventário e rastreio de um caso.",
        "anchors": [
          "Inventário não identificável.",
          "Itens registrados com sobreposição ou lacunas.",
          "A organização se repete, ainda que com granularidade irregular.",
          "Regras de decomposição evitam duplicidade e ligam etapas às entregas.",
          "Validações detectam itens órfãos e inconsistências por regras.",
          "Análise sugere fusões, divisões ou duplicidades com revisão de qualidade.",
          "Corrige metadados elegíveis e verifica vínculos; redesenho estrutural fica sob aprovação."
        ]
      },
      {
        "id": "P09",
        "name": "Padrão, exceções e retomada",
        "evidence": "Padrão praticado no fluxo normal e nas exceções relevantes; procedimento vigente e amostra, incluindo contingência.",
        "anchors": [
          "Sem padrão identificável.",
          "Instruções dispersas e exceções improvisadas.",
          "Execução recorrente reconhecível e tratamento básico de exceções.",
          "Padrão com versão, exceções e contingência testados em amostra ou simulação.",
          "Regras aplicam controles, registram desvios e acionam tratamento previsto.",
          "Análise recomenda tratamento ou prevê interrupção com qualidade avaliada.",
          "Aciona contingência ou corrige casos elegíveis, verifica integridade e permite intervenção humana."
        ]
      }
    ]
  },
  {
    "id": "D04",
    "legacyId": "D4",
    "name": "Melhoria e adaptação",
    "criteria": [
      {
        "id": "P10",
        "name": "Oportunidades com causa e evidência",
        "evidence": "Hipóteses de retrabalho, desperdício ou risco sustentadas por casos; backlog e análise causal.",
        "anchors": [
          "Oportunidades não registradas.",
          "Problemas relatados isoladamente.",
          "Problemas recorrentes registrados.",
          "Oportunidades vinculadas à evidência, causa provável, impacto e prioridade.",
          "Regras sinalizam padrões e vinculam registros de origem.",
          "Análise validada recomenda hipóteses e prioridades, com limites explícitos.",
          "Abre ou agrupa oportunidades elegíveis e verifica vinculação; não aprova investimento."
        ]
      },
      {
        "id": "P11",
        "name": "Mudança testada e aprovada",
        "evidence": "Alteração é testada, com responsáveis, aceite e reversão proporcionais; piloto, decisão e registro.",
        "anchors": [
          "Mudanças sem teste identificável.",
          "Testes pontuais e informais.",
          "Conjunto básico de verificações repetido.",
          "Hipótese, teste, aceite, responsáveis e reversão documentados e praticados.",
          "Testes e bloqueios baseados em regras são automatizados e auditados.",
          "Análise validada recomenda cenários e antecipa impactos.",
          "Aplica somente ajustes reversíveis e previamente autorizados, verifica o resultado e reverte ou escala."
        ]
      },
      {
        "id": "P12",
        "name": "Efeito e aprendizado incorporados",
        "evidence": "Comparação antes/depois com o mesmo recorte, revisão e atualização de práticas; registro de benefício e lições.",
        "anchors": [
          "Não se mede efeito.",
          "Percepção de efeito sem comparação.",
          "Comparações recorrentes, ainda com lacunas de período ou fonte.",
          "Efeito, limites e aprendizados registrados; padrão revisto quando pertinente.",
          "Rotina calcula e registra comparações conforme regras.",
          "Análise avaliada sinaliza efeitos inesperados e limites de atribuição.",
          "Abre revisão ou dispara reversão pré-autorizada sob condições definidas, confirmando resultado."
        ]
      }
    ]
  }
] as const;
export type ProcessCriterionId = typeof PROCESS_CATALOG[number]["criteria"][number]["id"];
