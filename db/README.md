# EVOLVE v1.6 — Data Foundation & Governance

**Status:** schema inicial de referência, sem provisionamento de banco ou aplicação corporativa integrada.

## Conteúdo
- `migrations/001_core_foundation.sql`: 11 tabelas, índices, FKs compostas com tenant e RLS forçada.
- `migrations/002_audit_guards.sql`: log append-only e identificação do ator autenticado.
- `tests/test_foundation_contract.py`: testes offline de contrato do schema.

## Execução em ambiente de desenvolvimento isolado
Requer PostgreSQL 15+ e usuário de migração dedicado. Nunca executar com credenciais de produção sem revisão e backup.
```bash
psql "$MIGRATION_DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_core_foundation.sql
psql "$MIGRATION_DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_audit_guards.sql
python -m unittest discover -s db/tests -v
```
**Não há configuração de runtime pronta**. As migrações não concedem acesso a papéis da aplicação. Não usar a conta de migração nas APIs.

## Segurança e limites
1. RLS depende de `SET LOCAL evolve.tenant_id` por transação. O backend **deve** derivar tenant e actor de sessão autenticada, verificar membership ativa e estabelecer contexto no início da transação. Nunca aceitar `tenant_id` enviado pelo navegador como autoridade.
2. Custom GUCs do PostgreSQL não são credenciais e podem ser alteradas por quem tiver execução SQL arbitrária. Portanto, **RLS baseada apenas em GUC não resiste a SQL injection**; exigir queries parametrizadas, papéis sem privilégios perigosos, bloqueio de SQL arbitrário e testes de penetração. Para isolamento forte contra SQL injection, projetar contexto protegido por funções SECURITY DEFINER cuidadosamente auditadas, roles por tenant ou outro modelo de identidade no banco.
3. O esquema define tipos de papéis, mas **não implementa autorização por operação, área, documento ou alçada**. A API deverá impor RBAC/ABAC, segregação de funções, verificação de estado e políticas de acesso a documentos.
4. `storage_key` representa referência ao armazenamento, não upload nem antivírus. Não armazenar documentos confidenciais antes de implementar criptografia, validação de arquivos, URL assinada e controle de acesso.
5. `audit_events` exige ator; gatilho bloqueia UPDATE/DELETE pela aplicação, mas administradores privilegiados podem modificar registros. Para evidência auditável, usar logs externos imutáveis e política de retenção.
6. FKs compostas reduzem risco de referência entre tenants. A tabela `organizations` e FKs para organização exigem provisionamento controlado por backend administrativo.
7. Não inclui `knowledge_chunks` da v1.3: a migração `001_knowledge.sql` usa tabela no schema público e não possui RLS. A integração deve migrar para `evolve`, com tenant uuid e política validada; **não executar aquela migração em produção como está**.
8. Não há migração de upgrade, rollback, testes de banco real, integração Next.js, login, backend de CRUD ou CI PostgreSQL nesta etapa.

## Ordem de integração sugerida
1. Revisar e executar migrações em PostgreSQL de teste, com duas organizações e usuários de papéis distintos.
2. Criar conta runtime sem BYPASSRLS e grants mínimos; testar consultas cruzadas e ausência de contexto.
3. Implementar autenticação, provisionamento, RBAC/ABAC e contexto transacional.
4. Integrar UI onboarding e inventário.
5. Compatibilizar base de conhecimento v1.3–v1.5 com modelo de tenant e segurança.
