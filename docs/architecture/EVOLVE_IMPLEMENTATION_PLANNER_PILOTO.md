# EVOLVE · Implementation Planner no NextDrop

## Fluxo
1. Em **Agentes → Propostas de orquestração**, gere o desenho NextDrop e confira suas evidências com o Quality Reviewer.
2. Registre a aprovação humana da proposta. Só uma proposta aprovada, com parecer referente à versão anterior e evidências ainda ativas, fica disponível ao Planner.
3. Clique em **Gerar plano de implantação**. O rascunho lista tarefas, papéis sugeridos, dependências, verificações pendentes e critérios de aceite. Papéis não são atribuições nominais. Nenhuma tarefa, compra, notificação ou mudança é disparada.

O modelo local sugere os papéis dentre opções autorizadas e não fixa metas. A API aplica critérios de aceite vinculados às fontes do caso, para que dados incertos, como a referência de 1.200 pacotes/hora, não virem exigências. A API preserva as ações, pendências e referências da proposta revisada e determina a dependência sequencial de cada etapa em relação à anterior, sem aceitar dependências inventadas pelo modelo. Os critérios ainda exigem revisão humana. Se a etapa não tiver fonte principal no parecer, ela é marcada para obter evidência antes de avançar. O plano não tem escopo, orçamento ou cronograma próprios e permanece um rascunho sujeito a nova revisão, mesmo quando a proposta original já foi aprovada.

## Ativação
- Siga os guias de [Process Designer](EVOLVE_PROCESS_DESIGNER_PILOTO.md) e [Quality Reviewer](EVOLVE_QUALITY_REVIEWER_PILOTO.md), em ambiente descartável com PostgreSQL e modelo local.
- Aplique `evolve-implementation-planner-migration.sql` depois das migrações A3 e Quality Reviewer. Para testes, aplique também `tests/sql/nextdrop-implementation-planner-fixtures.sql`. A conta da API recebe SELECT e INSERT, sem UPDATE ou DELETE.
- Ative `EVOLVE_IMPLEMENTATION_PLANNER_PILOT_ENABLED=true` somente nesse ambiente. A opção fica desligada por padrão. O plano é persistido e auditado na mesma transação; repetir a operação não duplica o registro. Modelo indisponível ou resposta inválida não gera substituto.
- Rode `npm run test:methods` e, com app e modelo no ar, `node --test tests/integration/nextdrop-implementation-planner-http.pg.test.mjs`. Use as variáveis de PostgreSQL, origem HTTPS e API dos guias anteriores. NextDrop é fictício: não envie dados reais neste piloto.
- Antes de produção: homologar Auth0 real, isolamento e revogação em staging, testar diferentes tipos de dependência e avaliar a qualidade dos critérios em mais casos. O próximo incremento pode acrescentar revisão específica do plano, com responsáveis confirmados e dependências explicitamente aprovadas.
