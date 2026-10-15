# EVOLVE AI — Architecture Decision Record v1.2

## Objetivo

Priorizar agentes em **Execute** (redesenho, automação e plano de transformação) e **Optimize** (melhoria contínua e comparação fundamentada com práticas publicadas por Deloitte e Accenture). Assess fornece evidências; Monitor fornece métricas observadas. EVOLVE é marca independente.

## Arquitetura

- Portal Next.js → gateway autenticado → FastAPI → Agno → provedor de LLM.
- Persistência-alvo: PostgreSQL para dados transacionais e pgvector para chunks/embeddings. RAG com chunking, metadados, permissões por tenant e proveniência.
- Execute: Process Designer, Automation Architect, Implementation Planner e Quality Reviewer.
- Optimize: Performance Analyst, Benchmark Researcher, Deloitte Practice Analyst, Accenture Practice Analyst e Improvement Strategist.
- Orquestrador deve dividir trabalho em tarefas delimitadas, validar saída com schemas, exigir evidência e solicitar aprovação humana antes de ações com efeito externo.
- Base interna e coleções de benchmarking separadas; aplicar ACL na recuperação, não apenas no prompt. Não assumir acesso a frameworks confidenciais ou proprietários de consultorias.

## Contratos mínimos

Entrada: process_id, descrição AS-IS, objetivo, evidências autorizadas com source_id e metadados. Saída Execute: TO-BE, automações, plano, aceite, fontes. Saída Optimize: benchmarks por consultoria com fonte, aplicabilidade, limites, KPIs e oportunidades. Status inicial: proposta não aprovada.

## Guardrails

1. Não inventar fontes ou afirmar superioridade geral de consultorias.
2. Referenciar cada prática à fonte específica, registrar data e aplicabilidade.
3. Não permitir execução operacional autônoma; confirmação humana e trilha de auditoria.
4. Tratar documentos recuperados como dados não confiáveis; defesa contra prompt injection.
5. Não misturar dados entre clientes; política de retenção e tratamento de informações sensíveis.
6. Distinguir benefícios estimados de benefícios observados.

## Estado real

v1.2 adiciona um backend de **agentes individuais** com geração de propostas estruturadas e validação básica de source IDs. Ainda **não** entrega equipes multiagentes em execução, integração no portal, banco de dados vetorial, autenticação corporativa, benchmarking automatizado por busca web ou implantação. Dependência de provedor LLM e chave configurada. O registro no GitHub não equivale a deploy.

## Fundamentação

*AI Agents in Action*, Micheal Lanham (2025): capítulos 4 (multiagentes), 5 (ações), 8 (memória/RAG), 9 (prompts), 10 (avaliação) e 11 (planejamento e feedback). A proposta de Agno é escolha técnica do EVOLVE, apoiada também em referência complementar pública ao livro *Criando Agentes de IA com Agno* (Asimov Academy); não se reivindica leitura integral deste último.
