# CSC EVOLVE v3.2 — Contratos de API para Biblioteca
Inclui validação estrita de payload para cadastro, versão numérica e mapeamento de erros HTTP sem divulgar mensagens internas. Campos tenantId e ownerId são recusados no payload: devem vir da sessão autenticada.
Testes executáveis com TypeScript transpileModule e node:test. Não cria rotas Next.js, autenticação Auth0 ou integrações reais; endpoints só serão expostos após validação de sessão, limites de upload, proteção contra abuso e testes E2E.
