# EVOLVE — Biblioteca documental v2.1 (fundação)
## Implementado nesta branch
- Esquema PostgreSQL multi-tenant para metadados, versões e eventos de auditoria, com RLS FORCE e índices.
- Contratos TypeScript para cadastro, consulta e versionamento com autorização por tenant, permissões e confidencialidade.
- Verificação de checksum, MIME, tamanho máximo de 10 MiB e controle otimista de versão por contrato.
## Não implementado
- Armazenamento físico de arquivos, upload HTTP, antivírus, download, API autenticada e execução de migrações em produção.
- O adapter PostgreSQL, transações de auditoria e testes reais de isolamento precisam ser entregues antes de uso corporativo.
- Nenhum documento privado está exposto no portal. Nenhuma integração com Pipefy.
## Segurança
- O contexto app.tenant_id deve ser configurado localmente à transação autenticada; usar usuário SQL sem BYPASSRLS.
- storage_key é referência opaca, não URL pública. Jamais servir arquivo sem nova autorização.
