# ASSESS — fronteira de persistência supervisionada

O serviço `src/lib/assess-review-service.ts` valida permissões `assess:review`, identidade autenticada fornecida pelo servidor, tenant, justificativa, referências e fingerprint da recomendação. Antes de gravar, verifica se todas as evidências pertencem ao tenant. O contrato `ReviewAuditStore.saveDecisionAndAuditAtomically` exige que decisão e evento de auditoria sejam confirmados na mesma transação; sem comprovante de ambos, a resposta não é considerada registrada.

## Limites atuais
- Não há rota HTTP, banco conectado, middleware de autenticação ou implementação PostgreSQL neste marco.
- O `AuthenticatedReviewPrincipal` deve ser criado exclusivamente a partir de identidade validada pelo backend, nunca de campos do navegador.
- O fingerprint ainda é apenas um identificador exigido, não há recomputação/verificação criptográfica.
- Um adaptador incorreto pode gravar dados e omitir comprovantes; a atomicidade e rollback precisam de testes PostgreSQL reais.
- É necessário checar autorização para o objetivo e a recomendação, não apenas tenant e evidências, antes de liberar produção.
- Não integrar com a UI demonstrativa como se ela já tivesse autenticação real.

## Próximos critérios de aceite
Integração com F1, RLS, transação PostgreSQL com rollback, idempotência/replay, versão da recomendação, autorização granular por objetivo, logs auditáveis, testes de concorrência e E2E autenticado. Sem merge ou publicação de produção sem gates.
