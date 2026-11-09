# ASSESS — Revisão humana demonstrativa

Rota `/agentes/revisao-assess`, acessível pela página `/agentes`. A interface recebe objetivo, tipo de diagnóstico, referências e qualidade declarada das evidências e disponibilidade de dados quantitativos. Exibe recomendação metodológica, alternativas e justificativa. Aprovar ou rejeitar exige comentário, mas registra decisão apenas na memória local do navegador, sem persistência.

Limitações: identidade `demo-tenant` fixa e fictícia, sem autenticação real, autorização de backend, auditoria persistida ou validação da origem das evidências. Nenhuma chamada de modelo de IA é realizada e nenhuma decisão executa ações. Antes do uso operacional: identidade autenticada do servidor, isolamento de tenants, controle de papéis, persistência auditável, integridade das evidências e testes E2E.

Gate: CI/typecheck verde, revisão de segurança e aceite técnico. Não publicar produção na Vercel sem solicitação expressa.
