# EVOLVE — Homologação segura (preflight)

Estado: **checklist operacional**, não comprovação de ambiente implantado. A aplicação pública permanece demonstrativa até autenticação, banco e API serem homologados.

## Separação de responsabilidades

- **Next.js/Vercel**: UI e adaptadores server-only. `EVOLVE_API_BASE_URL` deve apontar para backend HTTPS de homologação, sem credenciais, query ou fragment.
- **FastAPI**: verifica JWT OIDC assinado (issuer, audience, JWKS) e associa o `sub` a memberships ativas no PostgreSQL. Nunca confiar em tenant/role enviado pelo navegador.
- **PostgreSQL**: migrations executadas por conta administradora separada; runtime usa conta sem SUPERUSER, BYPASSRLS ou propriedade das tabelas. RLS FORCE habilitado e grants mínimos.
- **Identidade**: `EVOLVE_OIDC_ISSUER`, `EVOLVE_OIDC_AUDIENCE`, `EVOLVE_OIDC_JWKS_URL` somente no backend; `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET`, `APP_BASE_URL` na aplicação web quando provedor disponível. Um login web não substitui o token de acesso aceito pela API.
- **Banco**: `EVOLVE_RUNTIME_DATABASE_URL` somente no backend; credenciais de migration não devem ser reutilizadas em runtime.
- **Agentes**: `EVOLVE_AI_API_KEY` e `OPENAI_API_KEY` separados e exclusivamente no servidor; não habilitar endpoints com dados reais sem controles adicionais.

## Ordem obrigatória de homologação

1. Provisionar ambiente **isolado**, domínio TLS e banco de teste; configurar gestão de segredos e restrição de rede.
2. Aplicar migrations com conta própria, provisionar runtime não privilegiado e grants mínimos.
3. Rodar os testes PostgreSQL em banco **descartável**, incluindo isolamento entre organizações e tentativas de atualização cruzada.
4. Configurar provedor OIDC, audience e JWKS; validar tokens inválidos, expirados e com audience incorreta.
5. Criar **organizações e usuários sintéticos** com papéis distintos; testar autorização e segregação de funções.
6. Verificar fluxos processo → iniciativa → aprovação → execução → conclusão → Monitor, incluindo auditoria e rollback.
7. Conectar Next.js somente por rotas server-side autenticadas; conferir cookies, headers, CORS, rate limits e redaction de logs.
8. Exercitar observabilidade, backups/restauração, disponibilidade, alarmes e plano de rollback.
9. Somente após aceite documentado, considerar piloto com dados reais e consentimentos apropriados.

## Critérios de bloqueio (fail closed)

- Ausência de configuração de identidade, segredos ou API: **não habilitar dados reais**.
- Runtime PostgreSQL privilegiado, ausência de memberships ou RLS falhando: **bloquear publicação**.
- Falha de testes de autorização/isolamento ou falta de rastreabilidade: **bloquear homologação**.
- Não interpretar `GET /health` como prova de prontidão de banco, OIDC ou dependências.

## Evidências mínimas para aprovação

Registro do commit implantado; logs de CI e PostgreSQL; matriz de permissões testada; evidências de tentativas negadas; inventário de variáveis (nomes, nunca valores); teste de backup/restore; resultado de smoke tests; responsável pela aprovação e plano de rollback.

**Ação humana pendente:** escolher e configurar o provedor OIDC/Auth0, hospedar FastAPI e provisionar banco PostgreSQL. Nenhum segredo deve ser registrado no GitHub.
