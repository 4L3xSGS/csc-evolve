# EVOLVE AI v1.4 — Knowledge & Benchmark Engine

## Entrega de código

- Ingestão de textos **explicitamente fornecidos e autorizados** com metadados de origem.
- Segmentação em chunks com sobreposição e geração de embeddings via OpenAI `text-embedding-3-small` (1536 dimensões).
- Persistência de chunks e embeddings em PostgreSQL/pgvector, com substituição idempotente por tenant/source_id.
- Recuperação semântica filtrada por tenant e opcionalmente por Deloitte/Accenture.
- Montagem determinística de comparação que exige identificadores de fonte válidos, URL, data, aplicabilidade e limitações.
- Testes unitários sem chamadas externas.

## Fluxo proposto

1. Curador verifica licença/direitos, origem e conteúdo de cada documento.
2. Ingestão de fontes internas e externas autorizadas, sempre com `tenant_id` derivado de identidade confiável.
3. Recuperação contextual de evidências, separando os provedores Deloitte e Accenture.
4. Agentes do Optimize recebem apenas trechos pertinentes, com identificadores de fonte.
5. Revisor humano valida práticas, aplicabilidade e recomendações antes de aprovar qualquer iniciativa.

## Atenção: não é uma solução pronta para produção

Não há ingestão via API nem job agendado, nem autenticação, política RLS, provisionamento de banco ou integração do RAG aos agentes existentes. A busca retorna trechos mas ainda não retorna URL e data: a integração final deverá ampliar o adaptador para preservar a proveniência completa. O comparador valida associação a um `source_id`, mas **não verifica semanticamente** se a prática descrita é realmente sustentada pelo texto da fonte, nem se o domínio da URL pertence ao provedor declarado. É necessária curadoria e verificação de fonte. A ingestão envia texto ao provedor de embeddings; não enviar conteúdo confidencial sem aprovação e controles contratuais. Sem acesso a fontes públicas verificadas, não há corpus real Deloitte/Accenture.

## Critérios para integração operacional

- Testar migração SQL e busca vetorial em banco isolado, com tenants distintos.
- Acrescentar políticas RLS e autenticação corporativa.
- Capturar proveniência completa e verificar domínios, conteúdo e datas.
- Integrar recuperação aos Agno Teams e outputs estruturados.
- Medir precisão de citações, qualidade de recomendações, custo, latência e segurança.
- Adicionar política de retenção e exclusão de fontes.

Referências conceituais: Micheal Lanham, *AI Agents in Action*; Agno; material público Asimov Academy *Criando Agentes de IA com Agno*.
