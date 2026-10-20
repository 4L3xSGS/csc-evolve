# CSC EVOLVE v3.1 — Testes de comportamento sem serviços pagos
Testes executáveis com mocks do driver para TenantSqlPool (commit, rollback, contexto local e recusa de ator não autenticado), configuração segura e adaptador privado. Os testes usam TypeScript já instalado como dependência de desenvolvimento e o runner nativo node:test.
Limites: mocks não substituem PostgreSQL real, políticas RLS, armazenamento privado real, integração Auth0 ou testes E2E. Não há publicação em produção.
