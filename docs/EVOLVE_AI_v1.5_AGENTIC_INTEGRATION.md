# EVOLVE AI v1.5 — Agentic Integration (fundação)

## Escopo efetivamente implementado

- Orquestrador advisory de Execute e Optimize com contexto do processo e referências rastreadas por source_id.
- Recuperação semântica de benchmarks Deloitte e Accenture por organização e provedor, com indicação explícita de ausência de fontes.
- Injeção de runner para testes sem custos de LLM, mais adaptador Agno lazy para execução controlada.
- Contexto de Execute restrito a evidências fornecidas pelo chamador; evita misturar fontes externas sem classificação.
- Resultados são **rascunhos**, com revisão humana obrigatória, não recomendações automaticamente validadas.
- Testes unitários com busca simulada, sem banco nem credenciais.

## Integração ainda NÃO entregue

- Não há endpoint HTTP v1.5 nem autenticação por organização, nem portal conectado aos agentes.
- A busca v1.4 retorna apenas source_id/título/trecho/provedor/distância: **não fornece URL nem data**, portanto não sustenta ainda citações completas em benchmarking.
- O Agno Team pode produzir alegações ou citações inválidas: não há validador semântico, nem output estruturado garantido.
- Não há RLS, banco provisionado, ingestão autorizada ponta a ponta, monitoramento, avaliação de respostas ou aprovação persistida.
- O serviço v1.2 permanece separado: esta etapa não altera endpoints existentes.

## Próximos critérios de aceite

1. Resolver proveniência completa (URL, data, nível de acesso) e verificar origem das fontes.
2. Implementar autenticação corporativa, isolamento por tenant e RLS testado.
3. Criar API v1.5 com rate limits, limites de entrada e autorização de dados.
4. Introduzir schemas de respostas estruturadas e checagem de cada alegação contra evidência.
5. Integrar UI do portal e workflow de aprovação humana com trilha de auditoria.
6. Executar testes reais de Agno, pgvector, segurança, latência e custo antes do merge/produção.

## Execução de testes
`cd ai-service && python -m pytest tests/test_orchestration.py`

Dependências declaradas em `ai-service/requirements.txt`. Sem banco ou chave de IA, testes com mocks devem funcionar após instalar dependências.
