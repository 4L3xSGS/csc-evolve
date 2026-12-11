# AI-02 · Automation Architect
Execute, piloto consultivo para NextDrop sintético. Após desenho do Process Designer,
parecer Quality Reviewer da versão anterior e decisão humana de aprovação, o usuário
pode selecionar **Avaliar automação** em /agentes/propostas. O Implementation Planner
continua independente: o parecer não edita o desenho, a decisão ou o plano de implantação.

O modelo local escolhe entre opções limitadas por etapa e fonte (manter humano, coleta
em modo sombra, simular alertas ou adiar). O servidor verifica as opções, vincula
evidências e define pré-requisitos, riscos, verificação e contingência. A primeira etapa
não pode sugerir automação; capacidade não confirmada jamais vira um limiar. Etapa sem
fonte principal só pode ser adiada. Nenhum endpoint aciona integração, aprova investimento,
cria tarefa ou autoriza execução. Se o modelo falhar não é gravado um parecer substituto.

- Use somente o ambiente de teste. Siga o guia do Process Designer para Auth0/F1,
  origem HTTPS local e o modelo Qwen em loopback.
- Aplique as migrações de ASSESS/F1, ciclo, A3 e Quality Reviewer conforme o roteiro
  existente, seguidas de evolve-automation-architect-migration.sql. No banco descartável,
  aplique tests/sql/nextdrop-automation-architect-fixtures.sql para conceder SELECT/INSERT
  ao papel de teste. A migração não habilita nenhuma rota por si.
- Ligue EVOLVE_AUTOMATION_ARCHITECT_PILOT_ENABLED somente no piloto (false por padrão)
  e EVOLVE_AGENT_DECISION_HTTP_ENABLED. É possível revisar com os agentes de desenho e
  qualidade habilitados sem habilitar o Planner.
- POST /api/evolve/agent-decision?objectiveId=nextdrop-process-designer-demo com
  pilot=nextdrop-automation-architect, proposalId e expectedVersion. GET recupera
  architecture; consultas e gravações exigem F1 ativo. A gravação confere versão,
  escopo e evidências novamente, persiste um único parecer e registra auditoria no
  mesmo commit. Flag desligada, pré-condições ausentes ou falhas não geram parecer.
- Valide npm run test:methods e tests/integration/nextdrop-automation-architect-http.pg.test.mjs
  com um Next.js isolado, PostgreSQL, Auth0 mock de CI e a ponte local ativa.
  Defina PG_ADMIN_URL, PG_RUNTIME_URL, EVOLVE_HTTP_TEST_BASE e ASSESS_REVIEW_ALLOWED_ORIGIN
  como nos testes existentes. Login real, ambientes de clientes e eficácia em outros
  processos não são demonstrados por este piloto.

## Plano de ação exportável
Depois de gerar e consultar o parecer, use **Baixar plano de melhorias (.xls)** na
seção AI-02 de /agentes/propostas. Não é necessário chamar o modelo de novo.
O formato é Excel 97–2003 (BIFF8), não HTML renomeado. O escritor é SheetJS CE 0.20.3
fixado à distribuição oficial. A resposta é não cacheável e exige as mesmas
permissões e evidências ativas do parecer; versão incompatível ou parecer ausente
não geram arquivo. Rascunho: nada é autorizado ou executado pela exportação.

- **Plano de melhorias:** ação, dor associada, benefício principal e adicionais,
  frente (Processos, Tecnologia ou Capacitação) e situação.
- **Verificação e evidências:** etapa, fonte, pré-requisito, teste, contingência e
  pendência, ligados pelo ID da ação.
- **Leitura e rastreabilidade:** escopo, proposta, versões consultadas e aviso
  de que os benefícios são esperados, não medidos.

Capacitação só aparece como apoio condicional à coleta no piloto, sem alegar que
há deficiência de competência. Quando falta evidência, o arquivo propõe
investigar e não estima benefícios operacionais. A planilha não cria tarefas,
não atribui pessoas e não altera o plano do Implementation Planner.
