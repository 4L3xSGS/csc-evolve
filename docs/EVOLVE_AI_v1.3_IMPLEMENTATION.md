# EVOLVE AI v1.3 — Times e recuperação vetorial

## Implementado no código

- Factories Agno `execute_team()` e `optimize_team()`, com 4 e 5 agentes especialistas, respectivamente.
- Adaptador `search_chunks()` com SQL parametrizado, filtro obrigatório por `tenant_id` e filtro opcional por provedor.
- Migração SQL inicial de `knowledge_chunks`, pgvector, metadados de proveniência e índice HNSW.
- Testes básicos de composição de times (dependem da versão instalada de Agno).

## Fluxo-alvo

Assess e Monitor fornecem contexto autorizado → consulta semântica por tenant → equipe Execute/Optimize → revisão de evidências → proposta estruturada → aprovação humana → iniciativa.

## Limites e riscos

**Ainda não integrado:** o adaptador vetorial não gera embeddings, não ingere documentos e não é chamado pelos times ou endpoints v1.2. Os times são instanciáveis, mas ainda não expostos em API e não produzem propostas tipadas validadas. Não há banco provisionado nem credenciais de execução, nem políticas RLS implementadas. O filtro SQL por tenant não substitui autenticação e isolamento no banco. Nenhuma fonte Deloitte/Accenture foi coletada ou ingerida. Sem validação de qualidade das práticas ou direitos de uso, o benchmarking não pode ser considerado operacional.

A dimensão vetorial 1536 é uma decisão inicial: usar modelo de embeddings compatível, ou criar migração para outra dimensão. A busca HNSW em conjuntos pequenos pode demandar ajuste de índice e `ef_search`. Nunca incluir segredos em commits.

## Testes para aprovação

1. Instalar dependências com versões fixadas em ambiente de CI; testar compatibilidade Agno.
2. Subir PostgreSQL com pgvector, executar migração e testar busca por tenant, provedor e relevância.
3. Implementar autenticação corporativa e RLS antes de permitir dados de clientes.
4. Adicionar pipeline de ingestão, embeddings, chunking, controle de direitos, datas e fontes.
5. Integrar RAG e Teams com saídas Pydantic e validação das evidências recuperadas.
6. Testar prompts maliciosos, fontes falsas, vazamento entre tenants, custo e latência.
7. Revisar manualmente o benchmarking Deloitte × Accenture e as aprovações humanas.

Referência conceitual: Micheal Lanham, *AI Agents in Action*, capítulos 4, 8, 10 e 11. Referência de implementação: Agno e materiais públicos do curso *Criando Agentes de IA com Agno* (Asimov Academy).
