# ASSESS — Adaptador PostgreSQL de decisão e auditoria

Arquivo: `src/lib/assess-review-postgres.ts`.

O adaptador implementa `ReviewAuditStore` usando um `PgTransactionRunner` injetado. Ele executa duas inserções parametrizadas, em `assess_review_decisions` e `assess_review_audit`, dentro do mesmo callback de transação. Uma falha na segunda operação ou ausência de IDs lança erro, exigindo rollback pelo runner.

**Estado:** adaptador e testes de contrato implementados; sem conexão PostgreSQL real, migrações, RLS ou teste de rollback integrado. As tabelas são **propostas** e não devem ser tratadas como existentes.

## Requisitos antes de conectar ao F1
1. Confirmar o esquema e migrações reais do F1 e adequar nomes/colunas sem criar tabelas paralelas por suposição.
2. Implementar runner com BEGIN, COMMIT e ROLLBACK garantidos e tenant derivado do principal autenticado, com `SET LOCAL` em transação e RLS ativo.
3. Validar vínculo de objetivo, versão/fingerprint da recomendação, permissão granular e evidências com consulta real.
4. Testar rollback após falha da auditoria, concorrência, duplicidade/idempotência, isolamento entre tenants e autorização E2E.
5. Só então conectar rota HTTP e interface; manter a UI demonstrativa separada até homologação.

Não realizar publicação de produção Vercel sem solicitação explícita.

## Endurecimento do isolamento por tenant
O contrato PgTransactionRunner agora recebe explicitamente tenantId como primeiro argumento da transação. O runner real DEVE verificar que o tenant deriva da identidade autenticada e estabelecer contexto RLS com SET LOCAL dentro da mesma transação, com função de autorização adequada, sem aceitar tenant arbitrário do navegador. A suíte de contrato verifica o tenant repassado; não comprova aplicação de RLS em PostgreSQL real. Não considerar F1 reconciliado até inspeção do esquema/migrações da branch correta e testes integrados.

## Reconciliação com F1 (PR #75)
Inspecionadas as migrações F1 `docs/assess/postgres-evidence-migration.sql` e `docs/assess/evidence-review-audit-migration.sql` e o driver `src/lib/assess-evidence-postgres.ts` na HEAD `5e16b647`. A convenção real usa `app.tenant_id` e `app.actor_id` com RLS/FORCE RLS e papel runtime sem BYPASSRLS. O contrato do adaptador ASSESS agora exige ambos tenantId e actorId no runner; o esquema proposto está em `docs/assess/assess-review-decision-migration.sql`. Não confundir revisão de *evidência* do F1 com aprovação de *recomendação metodológica* desta PR. A migração não foi aplicada; driver F1 ainda não está integrado nesta branch. Resta validar com PostgreSQL real e reconciliar grants, rollback, idempotência e autorização por objetivo.

## Executor transacional implementado
`src/lib/assess-review-pg-runner.ts` implementa `PgTransactionRunner` sobre pool injetado. Usa BEGIN, `set_config('app.tenant_id', $1, true)`, `set_config('app.actor_id', $1, true)`, COMMIT, ROLLBACK em falha e release. Testes unitários com pool simulado em `tests/assess-review-pg-runner.test.mjs`. O pool deve ser configurado exclusivamente no servidor com papel runtime não-owner sem BYPASSRLS; a origem autenticada de tenant/actor permanece obrigação do chamador. Não é teste de integração PostgreSQL real. A aplicação da migração e os testes reais de RLS/rollback continuam bloqueadores.

## Testes de integração com PostgreSQL isolado
Workflow `.github/workflows/assess-postgres.yml` adiciona serviço PostgreSQL 16 descartável em GitHub Actions. Aplica `docs/assess/assess-review-decision-migration.sql` e executa `tests/sql/assess-review-postgres.integration.sql` via psql com ON_ERROR_STOP. Casos: inserção de decisão/auditoria, isolamento de tenant em SELECT/INSERT, spoofing de revisor, rollback de inserção quando auditoria falha e ausência de contexto RLS. São testes de SQL real, mas ainda não substituem integração HTTP autenticada, idempotência ou concorrência. O workflow precisa ser observado e ter conclusão SUCCESS no HEAD antes de considerar estes casos homologados. Banco temporário não altera produção.

## Idempotência e concorrência — marco de 09/11/2026
Adicionado campo obrigatório `idempotencyKey` ao contrato e INSERT. A migração proposta define UNIQUE (tenant_id, idempotency_key), impedindo duplicidade por tenant inclusive sob transações simultâneas. A suíte SQL testa rejeição de duplicidade e `tests/sql/assess-review-concurrency.sh` executa duas sessões psql concorrentes e exige exatamente um commit; integrado ao workflow isolado. Uma repetição atualmente é **rejeitada** por unique_violation, não retorna automaticamente o comprovante original: replays seguros com consulta do resultado anterior e equivalência de payload são evolução pendente. Não há deduplicação por objetivo, proteção contra múltiplas chaves para a mesma recomendação, nem endpoint autenticado. Executar CI no novo HEAD antes de homologar.

## Replay seguro com recuperação de recibo — 09/11/2026
O adaptador `createPgAssessReviewAuditStore` agora usa `INSERT ... ON CONFLICT (tenant_id, idempotency_key) DO NOTHING RETURNING id`. Em colisão, consulta a decisão existente no mesmo tenant e revisor, compara objetivo, decisão, justificativa, fingerprint e evidências (incluindo ordem), e exige auditoria persistida antes de devolver os IDs originais. Payload divergente, outro revisor ou auditoria ausente são rejeitados sem gravar nova auditoria. A restrição UNIQUE do PostgreSQL arbitra corridas entre inserts; ainda é necessário validar o caminho de replay em banco real, inclusive concorrência com auditoria e permissões. Testes de contrato adicionados em `tests/assess-review-postgres.test.mjs`. Não há autenticação HTTP ou homologação integrada F1. A política de produção permanece inalterada.

## Validação de CI e replay SQL — 09/11/2026
Workflow PostgreSQL #14 (run 42682994153) aprovado. CI #957 (run 42682993974) falhou em `npm run typecheck` com TS2322: `auditId: string | null` não satisfazia o contrato `string`. Corrigido com guarda `safeId` tipada como predicate `value is string`, sem remover a verificação de recibo ausente. Adicionada suíte `tests/sql/assess-review-replay.integration.sql` ao workflow para validar em PostgreSQL real recuperação de IDs, não duplicação de decisão/auditoria e restrição de revisor. A suíte SQL não invoca diretamente o adaptador TypeScript; integração do adaptador real com driver `pg` e teste E2E autenticado seguem pendentes. Aguardar CI no HEAD posterior à correção.

## Teste integrado TypeScript + PostgreSQL 16 — 09/11/2026
CI geral #969 e PostgreSQL #20 aprovados no HEAD fa51e70. Adicionado `tests/integration/assess-review-adapter.pg.test.mjs` que carrega os módulos TypeScript do adaptador e runner e utiliza driver `pg` contra banco efêmero PostgreSQL 16, com role `evolve_review_runtime` NOBYPASSRLS não proprietária. Cenários: criação de decisão/auditoria, replay idêntico com mesmos recibos, payload divergente rejeitado, outro revisor sem acesso ao recibo, seis chamadas concorrentes retornando um recibo único, contagem de uma decisão/uma auditoria, ausência de vazamento de contexto RLS entre transações. O driver `pg` é instalado somente no job de teste; não se afirma dependência de produção. A nova suíte ainda requer execução e aprovação no HEAD posterior; autenticação e autorização HTTP continuam fora do escopo.

## Segurança HTTP e autorização granular — 09/11/2026
Implementado contrato `src/lib/assess-review-http.ts` (handler POST injetável, não rota Next.js publicada): autenticação exclusivamente via resolvedor de sessão do servidor, rejeição 401 sem identidade, bloqueio de identidades de tenant/revisor divergentes, 415 sem JSON, 413 para payload grande, 400 para JSON inválido, fail-closed 503 sem adaptadores confiáveis. O servidor injeta tenant/revisor no comando, nunca aceita identidade de cliente como autoridade. `submitAssessReview` passa a exigir verificação de objetivo autorizado ao revisor no tenant e evidências pertencentes ao objetivo antes de transação auditada. Testes `tests/assess-review-http.test.mjs` e atualização da suíte de serviço cobrem negações de autenticação, permissão, tenant, objetivo, evidência e dependências ausentes. O endpoint de produção permanece DESATIVADO: ainda não existe resolvedor real de sessão, vínculo de autorização a dados F1, proteção CSRF/origin e conexão real da rota Next.js. Não confundir contrato HTTP testável com endpoint implantado; testes de CI do HEAD novo pendentes.
