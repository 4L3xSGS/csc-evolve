# Homologação real: Auth0, PostgreSQL, F1 e PRISMA

**Etapa final, após a conclusão do desenvolvimento integrado do EVOLVE e do PRISMA.**

 `EVOLVE authentication is not configured` é HTTP 503 de configuração **antes** do login. Não é erro de senha, nem se resolve liberando a rota pública. O build READY confirma implantação do código, não sessão, banco, permissões ou ativação do piloto.

## Configuração exclusiva de homologação

1. Confirmar uma aplicação **Regular Web Application** do Auth0 autorizada para teste e a origem HTTPS estável do **preview protegido** de `release/evolve-integracao`. Registrar `<origem>/auth/callback` em Allowed Callback URLs e a origem exata em Allowed Logout URLs, sem curinga. O projeto usa SDK v4 e rotas `/auth/*`; não usar as rotas antigas `/api/auth/*` em callbacks.
2. Na Vercel, escopo somente **Preview**, branch `release/evolve-integracao`, configurar `APP_BASE_URL` e `ASSESS_REVIEW_ALLOWED_ORIGIN` com a mesma origem. Configurar `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` e `AUTH0_SECRET` (32 bytes aleatórios em hexadecimal). Nunca enviar chaves, cookies ou strings de banco por chat, issues ou commits. Não reutilizar segredos da produção. Evitar configurar a origem por host de requisição ou URL efêmera.
3. Confirmar o PostgreSQL de homologação com TLS e identidades de migração e runtime separadas. O login web usa `ASSESS_REVIEW_DATABASE_URL` do runtime restrito, sem superusuário, propriedade ou bypass de RLS. Aplicar migrações F1, F3–F6, A3/Quality/Architecture e PRISMA em ordem no banco aprovado, sem aplicar fixtures de CI. Criar duas identidades de teste Auth0 autorizadas e vincular a organizações distintas no F1. As duas precisam de escopos e casos de avaliação próprios para verificar a separação. Não assumir acesso por e-mail ou metadados do usuário.
4. Habilitar `EVOLVE_PRISMA_RADAR_PILOT_ENABLED=true` somente após configuração e verificação dos pré-requisitos. Habilitar melhorias apenas quando as dependências estiverem disponíveis. Manter `EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION` vazia até o aceite metodológico. Verificar o novo preview do ramo, sem promover para produção nem reduzir a proteção da Vercel.

## Verificação controlada

Executar `node tools/prisma-staging/preflight.mjs` em contexto seguro com as variáveis já carregadas pelo administrador. O utilitário exige `EVOLVE_STAGING_PREFLIGHT=true`, `EVOLVE_STAGING_EXPECTED_ORIGIN`, `EVOLVE_STAGING_EXPECTED_PG_HOST` e `EVOLVE_STAGING_EXPECTED_DATABASE` aprovados separadamente. Rejeita a origem conhecida de produção, mocks e destino divergente. Verifica metadados públicos do emissor Auth0 e consulta o banco em transação de leitura para confirmar TLS verificável, papel de runtime, migrações essenciais e RLS forçada. Só apresenta estados e nomes operacionais, não imprime credenciais ou dados. **Pré-verificação não é login nem homologação.**

- Confirmar acesso convidado negado e login/logout pelo Auth0 real. Verificar retorno à origem e reaplicação da proteção após logout. Não guardar cookies no repositório.
- Depois de iniciar sessões reais por canal seguro, executar `npx playwright test --config playwright.prisma-staging.config.mjs` com `EVOLVE_PRISMA_STAGING_ENABLED=1`, `EVOLVE_PRISMA_STAGING_ORIGIN`, `EVOLVE_PRISMA_STAGING_ALLOWED_HOST`, `EVOLVE_PRISMA_STAGING_AUTH0_ISSUER` e `EVOLVE_PRISMA_STAGING_A_{OBJECTIVE,PROCESS,ASSESSMENT,STATE}` / `EVOLVE_PRISMA_STAGING_B_{OBJECTIVE,PROCESS,ASSESSMENT,STATE}` (cada chave expandida). Estados são arquivos privados fora do checkout, um por organização. Se a barreira da Vercel exigir sessão, fornecer um estado separado de convidado `EVOLVE_PRISMA_STAGING_GUEST_STATE`, sem sessão Auth0. O runner só lê, não segue redirecionamento que contém parâmetros de autorização e não grava trace, vídeo ou screenshots.
- Com uma sessão autorizada por organização, confirmar que cada identidade pode abrir seu próprio caso e avaliação e não pode abrir o da outra; verificar revogação de F1/evidência. Não substituir por sessão simulada. Usar apenas casos de teste autorizados e recuperar somente o mínimo necessário.
- Testar por Assess → A03: registro, relatório, recarga do histórico, metas, radar parcial e proteção das áreas de revisão. Validar integração e exportação quando critérios, evidências e aprovações autorizadas existirem. Checar em celular e desktop.
- Registrar commit, momento, estados HTTP e evidências redigidas no Manual. Entregar link de homologação ao usuário só depois de login e navegação verificados. Merge e produção continuam sob autorização separada.

Referências: [SDK oficial Auth0 Next.js](https://github.com/auth0/nextjs-auth0) e [variáveis por ambiente na Vercel](https://vercel.com/docs/environment-variables/manage-across-environments).
