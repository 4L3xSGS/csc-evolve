# EVOLVE AI — Agent Foundation v1.8

Status: especificação inicial; **não** representa agentes operacionais implantados.

## Princípios
- Preservar o ciclo Evaluate → Value → Orchestrate → Learn → Validate → Expand.
- Alinhar Assess, Execute, Monitor e Optimize às práticas de gestão por processos do BPM CBOK.
- Evoluir de automatizado a inteligente e autônomo por gates verificáveis, nunca por promessa de autonomia.
- Default deny para ferramentas, isolamento por tenant, menor privilégio, auditoria e aprovação humana.
- Não enviar dados sensíveis a provedores sem base legal, configuração explícita e controle de retenção.

## Catálogo de agentes (primeiro corte)
| ID | Agente | Macrocapacidade | Entrada | Saída | Ação permitida na fase 1 |
|---|---|---|---|---|---|
| AI-01 | Diagnostic Agent | Assess | Inventário, indicadores, entrevistas | Diagnóstico fundamentado e lacunas | Somente leitura |
| AI-02 | Maturity Agent | Assess | Evidências e critérios de maturidade | Score explicável e evidências faltantes | Somente leitura |
| AI-03 | Execution Agent | Execute | Backlog, responsáveis, políticas | Plano e proposta de ação | Propor; execução com aprovação |
| AI-04 | Process Copilot | Execute | Processo, regras, documentação | Orientação contextual e sugestões | Somente leitura |
| AI-05 | Monitoring Agent | Monitor | Séries temporais, SLAs e eventos | Alertas com evidência e severidade | Propor alertas |
| AI-06 | Compliance Agent | Monitor | Políticas e trilhas de auditoria | Riscos e inconformidades | Somente leitura |
| AI-07 | Optimization Agent | Optimize | Baseline, gargalos e custos | Hipóteses e oportunidades priorizadas | Somente leitura |
| AI-08 | Value Agent | Optimize | Custos, ganhos, premissas | Business case com cálculo rastreável | Somente leitura |

## Contrato mínimo de execução
Entrada: tenant_id, actor_id, agent_id, correlation_id, process_id opcional, objective, evidence_refs, policy_version.
Saída: run_id, status, findings[], recommendations[], evidence_refs[], confidence_assessment, approvals_required[], audit_ref, model_version, prompt_version.

Estados: queued → running → awaiting_approval | completed | failed | cancelled.
Nunca confiar em tenant_id e actor_id fornecidos pelo próprio modelo; derivar do contexto autenticado.
Nenhuma recomendação pode alegar validação empírica sem evidência referenciada.
Toda operação mutável exige política explícita, idempotency_key e aprovação quando aplicável.

## Orquestrador
1. Autenticar, autorizar e resolver escopo do tenant.
2. Classificar objetivo e selecionar agente por capacidade registrada.
3. Recuperar contexto autorizado com proveniência e isolamento.
4. Executar ferramentas em allowlist com limites de tempo/custo.
5. Validar formato, evidências, regras de negócio e riscos.
6. Solicitar aprovação humana antes de ações de impacto.
7. Persistir resultado e trilha de auditoria sem segredos.
8. Medir qualidade, latência, custo e resultados operacionais.

## Primeiro incremento implementável
- Definir contratos TypeScript validados em runtime.
- Criar registro tipado de agentes e políticas de ferramentas.
- Implementar orquestrador inicialmente determinístico com provider mock.
- Criar endpoint autenticado, sujeito à fundação de identidade efetivamente integrada.
- Implementar AI-01 Diagnostic Agent com fixtures sintéticas, sem acesso a dados de produção.
- Testar isolamento entre tenants, acesso negado, aprovação, timeout, cancelamento, injeção de prompt e ausência de evidências.
- Adicionar métricas e documentação de operação.

## Critérios de aceite
- Execução demonstrável ponta a ponta em ambiente de teste, com resultados reproduzíveis.
- Zero ações externas não aprovadas; zero vazamento entre tenants nos testes.
- Toda conclusão apresenta fontes, limitações e identificador de execução.
- Testes de segurança e CI verdes antes de considerar merge.
- Nenhum merge automático. Revisão humana obrigatória.

## Dependências e riscos
Existem branches anteriores de IA e governança. Antes de implementar runtime, comparar diferenças e PRs dessas branches com main, identificar código reutilizável e evitar implementações duplicadas. O README da main consultado em 19/10/2026 ainda descreve interface demonstrativa sem IA operacional. Validar estado efetivo de integrações, autenticação e persistência antes de habilitar ferramentas reais.
