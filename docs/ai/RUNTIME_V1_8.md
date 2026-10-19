# EVOLVE AI — Runtime consultivo v1.8

## Entrega
- src/lib/evolve-ai/provider.ts: contrato de provedor, mock e adaptador HTTP compatível com Chat Completions.
- src/lib/evolve-ai/runtime.ts: execução consultiva após autorização pelo orquestrador.
- Agentes habilitados nesta fase: Execute e Optimize.

## Limites
A saída do modelo é apenas recomendação textual. Nenhuma ferramenta de execução, Pipefy, RAG ou ação externa está habilitada. Não há endpoint público, UI, persistência de auditoria ou implantação.

## Antes de produção
Validar integração com autenticação real, isolamento de tenant, timeout, quotas, proteção de endpoint contra SSRF, gestão de segredos, classificação de dados, proteção contra prompt injection, formato de resposta, logging redigido e aprovação humana.

## Validação pendente
Executar typecheck, lint, testes de unidade e build em CI. Inspecionar branches anteriores e reconciliar eventuais implementações duplicadas.
