# EVOLVE · Quality Reviewer no NextDrop

## Fluxo de homologação

1. Em **Agentes → Propostas de orquestração**, gere uma proposta do Process Designer para NextDrop.
2. Com a proposta pendente, escolha **Conferir evidências com IA**. O segundo agente sugere no máximo uma fonte principal já citada por etapa (ou sinaliza que nenhuma é suficiente) e aponta uma verificação faltante.
3. Confira o parecer e registre a decisão no formulário humano. A análise não altera o texto da proposta, o status, a versão da decisão ou os efeitos autorizados. O parecer pode ser consultado após a decisão, vinculado à versão que ele avaliou.

A classificação “fonte sugerida, a confirmar” não certifica que uma fonte sustenta a proposta. Os trechos exibidos vêm do catálogo fixo, não do texto do modelo. A qualidade semântica ainda precisa ser medida em cenários variados. Orquestrador e Inteligência Metodológica continuam transversais; Assess e Monitor não acionam agentes operacionais próprios.

## Ativação reversível e critérios

- Prepare o ambiente **descartável**, incluindo [Process Designer](EVOLVE_PROCESS_DESIGNER_PILOTO.md), e aplique `evolve-quality-reviewer-migration.sql` depois de A3. Em ensaio, `tests/sql/nextdrop-quality-reviewer-fixtures.sql` concede somente leitura e inserção no novo registro ao usuário de execução. Não aplique em produção.
- Mantenha `EVOLVE_QUALITY_REVIEWER_PILOT_ENABLED=false` fora desse ambiente. Ative junto de A3 e, para criar novas propostas do piloto, da opção do Process Designer. Ambos podem usar o mesmo modelo local: instruções, contratos e chamadas são separados. Nenhuma chave paga é necessária.
- O acesso e as evidências são conferidos antes da chamada à IA e novamente ao salvar. O relatório é separado e imutável para a conta da API. A gravação e a auditoria acontecem na mesma transação. A versão é conferida de novo após a geração: uma decisão humana concorrente impede o registro do parecer fora da versão pendente.
- Se a revisão automática falhar, o rascunho existente permanece intacto. A decisão humana pode ser tomada sem parecer. Não há resposta simulada nem aprovação automática.
- `npm run test:methods` testa o contrato. Com o servidor local e o PostgreSQL configurados, rode `node --test tests/integration/nextdrop-quality-reviewer-http.pg.test.mjs` com `PG_ADMIN_URL`, `PG_RUNTIME_URL`, `EVOLVE_HTTP_TEST_BASE` e `ASSESS_REVIEW_ALLOWED_ORIGIN`.
- Antes de usar com clientes: Auth0 real em staging, isolamento e revogação entre organizações, avaliação humana de precisão/falsos positivos e validação com casos mais variados. Próximo candidato após firmar esse conjunto de avaliação: **Implementation Planner**, para converter um desenho revisado num plano com responsáveis, dependências e critérios de aceite, sem execução automática.
