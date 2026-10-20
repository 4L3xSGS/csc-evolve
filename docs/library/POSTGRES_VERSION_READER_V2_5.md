# Biblioteca v2.5 — Leitura de versões no PostgreSQL
Implementa DocumentVersionReader para versões persistidas, com transação por tenant, SQL parametrizado, validação de escopo e de integridade de metadados. A branch parte da v2.4 ainda não integrada; PR deve apontar para a branch v2.4 e só ser integrado depois dela.
Limitações: não inclui implementação concreta de LibrarySqlPool, storage físico, autenticação HTTP, migração aplicada nem upload inicial. A leitura exige pool de aplicação com RLS ativo e credenciais sem BYPASSRLS.
Próximo incremento: transação PostgreSQL segura e fluxo de criação inicial de documento com arquivo.
