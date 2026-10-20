# EVOLVE — Biblioteca v2.2: adaptador PostgreSQL
## Entrega
PostgresDocumentRepository implementa operações de metadados com queries parametrizadas, auditoria transacional e versionamento com controle otimista de concorrência. A interface LibrarySqlPool exige transação vinculada ao tenant e ao ator autenticado.
## Restrições
O adapter da transação autenticada, aplicação de migrações e armazenamento físico não estão conectados ao runtime. Não usar diretamente com usuário de banco privilegiado. O método list devolve metadados que precisam de filtragem de confidencialidade no serviço antes de exibição; não expor diretamente como endpoint.
## Próximas etapas
Implementar pool seguro (BEGIN, SET LOCAL app.tenant_id com parâmetro, COMMIT/ROLLBACK), object storage privado, upload/download autenticados, validação MIME por conteúdo, antivírus, políticas de autorização por documento, testes de integração com PostgreSQL e E2E.
