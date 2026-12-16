// Manual Mestre, catálogo v0.3. D01–D04 remain in catalog.ts for historical compatibility.
export const COMPANION_CATALOG = [
  {
    "id": "D05",
    "name": "Capacidade e continuidade",
    "criteria": [
      {
        "id": "PE01",
        "name": "Competência demonstrada",
        "evidence": "Amostra de execução ou simulação por função; registro da avaliação.",
        "anchors": [
          "Não há capacidade demonstrada.",
          "O domínio depende de uma pessoa e não foi verificado para a equipe.",
          "A equipe demonstra execução rotineira em casos típicos.",
          "Competências e exceções críticas são avaliadas e lacunas são tratadas.",
          "Regras identificam lacunas por função e acionam reciclagem.",
          "Análise de erros recomenda treinamento e tem utilidade verificada.",
          "Aciona intervenções de baixo risco pré-aprovadas e verifica a aprendizagem; habilitação crítica exige alçada humana."
        ]
      },
      {
        "id": "PE02",
        "name": "Cobertura e substituição",
        "evidence": "Escala, matriz de substituição e exercício de continuidade.",
        "anchors": [
          "Impossível substituir o executor no recorte avaliado.",
          "Substituição improvisada.",
          "Substituto habitual assume casos típicos.",
          "Cobertura por função e contingência estão testadas e atualizadas.",
          "Regras encaminham casos a substitutos elegíveis e registram o aceite.",
          "Análise prevê lacunas de cobertura com desempenho validado.",
          "Reequilibra trabalho dentro da alçada, verifica continuidade e escala exceções."
        ]
      }
    ]
  },
  {
    "id": "D06",
    "name": "Controles e intervenção",
    "criteria": [
      {
        "id": "PE03",
        "name": "Controles humanos e supervisão",
        "evidence": "Amostra de aprovações, segregação, exceções e, se aplicável, ensaio de intervenção.",
        "anchors": [
          "Controle relevante comprovadamente ausente.",
          "Controle informal e reativo.",
          "Controle recorrente, mas incompleto em exceções.",
          "Controles críticos, segregação e intervenção são definidos, praticados e testados segundo o risco.",
          "Sistema aplica travas por regra e preserva decisão humana quando exigida.",
          "Análise avaliada sinaliza desvios e recomenda inspeções.",
          "Contém desvios de baixo risco dentro da alçada, permite parada e verifica recuperação sem substituir aprovações críticas."
        ]
      }
    ]
  },
  {
    "id": "D07",
    "name": "Qualidade e rastreabilidade",
    "criteria": [
      {
        "id": "DD01",
        "name": "Origem e qualidade dos dados",
        "evidence": "Amostra rastreada à origem; catálogo, controles e registro de correções.",
        "anchors": [
          "Dados críticos sem origem rastreável.",
          "Fontes reconhecidas apenas em casos pontuais.",
          "Origem rastreável nas rotinas, com checagem parcial.",
          "Definições, donos, origem e controles de qualidade comprovados.",
          "Regras validam dados e registram falhas e linhagem.",
          "Análise detecta novos padrões de falhas com qualidade avaliada.",
          "Isola ou corrige dados elegíveis, confirma integridade e encaminha exceções."
        ]
      }
    ]
  },
  {
    "id": "D08",
    "name": "Medição e benefícios",
    "criteria": [
      {
        "id": "DD02",
        "name": "Indicador reproduzível",
        "evidence": "Ficha, fórmula, polaridade, fonte, unidade, período e reconciliação.",
        "anchors": [
          "Sem indicador para o resultado crítico.",
          "Medida ad hoc sem recorte estável.",
          "Medida recorrente com lacunas de definição.",
          "Outra pessoa reproduz o cálculo e explica recorte e limitações.",
          "Cálculo e controles de integridade executados por regra.",
          "Detecção ou previsão de desvio validada contra dados históricos e recentes.",
          "Aciona rotina autorizada para restaurar integridade da medição e confirma consistência."
        ]
      },
      {
        "id": "DD03",
        "name": "Benefício verificável",
        "evidence": "Linha de base, realizado, premissas, decisão do responsável e ausência de dupla contagem.",
        "anchors": [
          "Nenhum benefício mensurado.",
          "Percepção ou estimativa informal.",
          "Estimativa recorrente com premissas parciais.",
          "Estimado, observado e validado são distintos; comparação auditável.",
          "Conciliação e checagem de duplicidade automatizadas.",
          "Análise avaliada testa cenários e explicações alternativas.",
          "Investiga ou reabre validações elegíveis sob regras; validação financeira continua humana."
        ]
      }
    ]
  },
  {
    "id": "D09",
    "name": "Digitalização e integração",
    "criteria": [
      {
        "id": "TE01",
        "name": "Dados estruturados na execução",
        "evidence": "Amostra de casos com campos, identificador e vínculos de eventos.",
        "anchors": [
          "Registro estruturado relevante ausente.",
          "Registros digitais isolados ou não estruturados.",
          "Campos e identificadores usados com regularidade em parte do fluxo.",
          "Dados relevantes estruturados de ponta a ponta no recorte, com regras e responsáveis.",
          "Validações e vínculos entre eventos são aplicados automaticamente.",
          "Análise avaliada detecta registros incompletos ou incoerentes pelo contexto.",
          "Corrige ou encaminha inconsistências elegíveis e verifica o registro."
        ]
      },
      {
        "id": "TE02",
        "name": "Integração e recuperação técnica",
        "evidence": "Rastreio entre sistemas e teste de falha ou restauração.",
        "anchors": [
          "Fluxo depende de cópia sem controle.",
          "Trocas pontuais e dependentes de pessoas.",
          "Transferência previsível, mas com redigitação ou recuperação manual.",
          "Interfaces, rastreio e recuperação técnica documentados e testados.",
          "Transferência e tratamento de falhas por regras, sem duplicidade.",
          "Previsão ou diagnóstico de falhas avaliado em situações representativas.",
          "Recupera ou redireciona transações permitidas e confirma integridade; mantém parada e reversão."
        ]
      }
    ]
  },
  {
    "id": "D10",
    "name": "Automação confiável",
    "criteria": [
      {
        "id": "TE03",
        "name": "Execução automática de etapa relevante",
        "evidence": "Regra, registros de execução, cobertura, falhas, responsável e teste de recuperação.",
        "anchors": [
          "Nenhuma oportunidade ou regra identificada no recorte aplicável.",
          "Propostas isoladas sem mapeamento.",
          "Repetição e regras candidatas identificadas.",
          "Etapa padronizada, exceções mapeadas e automação testada antes de liberar.",
          "Etapa relevante executada automaticamente com resultados e falhas rastreados.",
          "Análise avaliada identifica padrões de falha e recomenda ajustes.",
          "Executa apenas ajustes operacionais reversíveis e delegados, confirma resultado e escala quando necessário."
        ]
      }
    ]
  },
  {
    "id": "D11",
    "name": "Apoio à decisão e avaliação",
    "criteria": [
      {
        "id": "IA01",
        "name": "Qualidade da recomendação",
        "evidence": "Casos de referência, medida e limiar de qualidade, registro de recomendações e revisão.",
        "anchors": [
          "Não há apoio documentado no uso aplicável.",
          "Processo usa julgamento individual sem critérios comuns.",
          "Referências e critérios são usados com regularidade.",
          "Regras de decisão, responsáveis e casos de avaliação estão definidos.",
          "Regras automatizadas geram orientação rastreável em casos previstos.",
          "Modelo ou análise contextual melhora ou complementa a referência com qualidade verificada e monitorada.",
          "Usa a recomendação para ação elegível, compara efeitos e interrompe ou escala se sair da tolerância."
        ]
      },
      {
        "id": "IA02",
        "name": "Evidência e incerteza na decisão",
        "evidence": "Amostra de decisões com fonte, limite, indicação de incerteza e decisão humana quando exigida.",
        "anchors": [
          "Decisões sem evidência identificável.",
          "Justificativa pontual.",
          "Fontes usuais são consultadas, com lacunas de registro.",
          "Decisões registram fonte, limite e revisão proporcional.",
          "Regras bloqueiam recomendações sem evidência mínima ou escopo válido.",
          "Resposta inclui incerteza avaliada e revisão de casos ambíguos.",
          "Abstém-se ou escala quando a evidência é insuficiente; verifica efeitos quando a ação foi delegada."
        ]
      }
    ]
  },
  {
    "id": "D12",
    "name": "Delegação e supervisão",
    "criteria": [
      {
        "id": "IA03",
        "name": "Ação delegada e controle de efeito",
        "evidence": "Matriz de alçadas, logs, teste de parada, verificação e reversão.",
        "anchors": [
          "Sem alçada ou mecanismo de controle no uso aplicável.",
          "Ações excepcionais dependem de autorização informal.",
          "Permissões recorrentes, sem verificação completa.",
          "Alçadas, limites, supervisão e caminho de reversão são definidos e testados em cenário controlado.",
          "Rotinas determinísticas autorizadas operam com travas, logs e fallback.",
          "Sistema propõe ações com contexto e qualidade verificada; ao humano cabe executar ou aprovar caso a caso.",
          "Decide e age sem aprovação caso a caso apenas na alçada explícita; verifica efeitos, permite intervenção e reverte ou escala."
        ]
      }
    ]
  }
] as const;
