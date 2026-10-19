# EVOLVE AI v1.9 — Cinco frentes

1. **Persistência:** migração PostgreSQL de evidências com RLS e repositório de consulta parametrizada.
2. **Recuperação e qualidade:** busca lexical restrita a IDs autorizados, trechos e fontes; checagem estrutural de citações (não valida fatos).
3. **Feedback:** contrato de registro de avaliações humanas; não há persistência implementada nem aprendizado automático.
4. **Workspace:** rotas /agentes/execute e /agentes/optimize com prévia ilustrativa local, sem API de IA ou autenticação.
5. **Governança de ações:** agentes permanecem consultivos, sem integração com Pipefy ou execução externa.

## Restrições antes da produção
- Aplicar migração com role sem BYPASSRLS e contexto transacional SET LOCAL app.tenant_id.
- Testar SQL real, isolamento entre tenants, transações e logs de auditoria.
- Validar identidade server-side, RBAC, autorização de evidências por documento, sanitização e classificação.
- Adicionar embeddings/RAG e avaliação factual com evidências verificadas.
- Criar API autenticada para o workspace, persistência de feedback e revisão humana.
- Não integrar Pipefy. Qualquer futura ação operacional exigirá decisão explícita de produto, revisão humana e auditoria.
- Rodar CI e revisar segurança antes do merge.

**Nenhuma integração de produção ou operação externa foi habilitada nesta entrega.**
