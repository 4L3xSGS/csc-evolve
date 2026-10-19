# EVOLVE AI — Propostas estruturadas

Este incremento adiciona a geração consultiva de propostas estruturadas em JSON para agentes Execute e Optimize.

A execução primeiro passa pelo orquestrador de autorização e depois solicita um JSON ao provedor configurado. O resultado é validado quanto à estrutura e limites. Toda proposta exige aprovação e é marcada como não executada.

**Importante:** o validador não confere a veracidade do conteúdo, não autentica referências de evidência e não substitui políticas de segurança. Não há ações reais, endpoints, UI, persistência ou integração com Pipefy.

Próximo gate: testes funcionais reais, mock que produza o contrato estruturado, limites de tempo e custo, configuração segura de provedor e auditoria.
