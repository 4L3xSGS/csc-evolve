# CSC EVOLVE v3.0 — Integração da Biblioteca (preparação)
## Frentes desenvolvidas em paralelo
1. PostgreSQL: configuração de conexão server-only e validação de URL, para futuro driver/pool real.
2. Storage: adaptador para SDK de bucket privado, sem fornecedor contratado nem configurado.
3. API: fachada de operações com principal autenticado resolvido pelo servidor, sem confiar em tenant/owner do cliente.
4. Segurança: testes estruturais de autorização e chaves privadas; falta teste com banco real, RLS e storage.
5. Deploy: configuração por variáveis de ambiente, sem publicação automática na Vercel.
## Restrições importantes
As funções api* são uma fachada de aplicação, **não** rotas HTTP publicadas. Não há driver PostgreSQL instalado, client de storage implementado, integração com sessão Auth0 nem credenciais. Não ativar em produção até validar políticas RLS, quotas, malware, MIME, concorrência, logging e proteção contra abuso.
## Plano de publicação
Integrar PRs encadeados em ordem (#62, #63, #64, #65, v3.0), executar CI e testes E2E em ambiente isolado, configurar secrets no servidor e somente então publicar na Vercel quando o limite de builds liberar. Não conectar Pipefy.
