# EVOLVE AI — Escopo prioritário Execute e Optimize

## Decisão de produto
Os agentes de IA pertencem prioritariamente às macrocapacidades **Execute** e **Optimize**. Assess e Monitor continuam como capacidades de diagnóstico e observabilidade, oferecendo dados, contexto e evidências, sem exigir agentes próprios nesta fase.

## Execute
- Execution Agent: planejamento e propostas de execução supervisionada.
- Process Copilot: orientação contextual e consulta a procedimentos autorizados.
- Workflow Agent: coordenação de etapas, filas e dependências.
- Automation Agent: propostas de automação e execução somente mediante política e aprovação.

## Optimize
- Optimization Agent: identificação de gargalos e melhorias.
- Opportunity Agent: identificação e priorização de oportunidades.
- Simulation Agent: avaliação de cenários e hipóteses com premissas explícitas.
- Value Agent: quantificação rastreável de benefícios e business cases.

## Núcleo compartilhado
EVOLVE AI Orchestrator, autorização por tenant, catálogo de ferramentas, trilha de auditoria, limites operacionais, evidências, avaliação e human-in-the-loop.

## Sequência de entrega
1. Inspecionar e reconciliar código e PRs preexistentes.
2. Contratos e orquestrador com testes e provider mock.
3. Primeiro agente Execute em ambiente de teste.
4. Primeiro agente Optimize em ambiente de teste.
5. Integração gradual ao portal, dados autorizados e gates de segurança.

Este documento prevalece sobre a distribuição de agentes por quatro macrocapacidades sugerida no catálogo exploratório anterior. Nenhum agente operacional foi implementado por esta alteração documental.
