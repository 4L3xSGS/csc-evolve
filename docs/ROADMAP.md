# Roadmap EVOLVE

## v0.1 — Portal inicial
- [x] Base Next.js, TypeScript e Tailwind CSS
- [x] Página inicial responsiva e navegação por seções
- [x] Framework Assess / Execute / Monitor / Optimize
- [x] EVOLVE: Evaluate / Value / Orchestrate / Learn / Validate / Expand
- [x] Jornada Automatizado / Inteligente / Autônomo
- [x] Validação automatizada de dependências no GitHub Actions (execução #10)
- [x] Catálogo navegável de etapas e produtos
- [ ] Revisão visual e funcional em navegador
- [ ] CI validado em execução real

## v0.2 — Produto operacional
- [ ] Autenticação e controle de acesso (Auth.js)
- [ ] PostgreSQL e Prisma
- [ ] Integração Pipefy GraphQL e gestão de segredos
- [ ] Cadastro de processos, diagnósticos e iniciativas
- [ ] Indicadores reais e trilha de auditoria
- [ ] Testes Vitest e Playwright

## v0.3 — Inteligência e escala
- [ ] Camada de IA desacoplada, governança e observabilidade
- [ ] Orquestração e recomendações assistidas
- [ ] Evolução progressiva de autonomia com aprovação humana

> Itens de v0.2/v0.3 são planejamento, não funcionalidades implementadas.


## Arquitetura multiagente — decisão de referência (09/11/2026)

**Regra de fronteira:** agentes de IA operacionais existem somente nas macrocapacidades EXECUTE e OPTIMIZE. ASSESS e MONITOR são capacidades de produto e fontes de contexto, diagnósticos, métricas e evidências; não possuem agentes operacionais próprios. O EVOLVE AI Orchestrator e a Inteligência Metodológica são serviços transversais de coordenação e decisão assistida. Governança, autorização F1, auditoria e revisão humana são controles transversais, não agentes autônomos.

**Catálogo-alvo de papéis (proposta, não implementação homologada):**
- Transversais: AI-00 EVOLVE AI Orchestrator; Inteligência Metodológica (seleção justificada e parcimoniosa de métodos, inclusive opção sem método formal).
- EXECUTE: AI-01 Process Designer; AI-02 Automation Architect; AI-03 Implementation Planner; AI-04 Quality Reviewer.
- OPTIMIZE: AI-05 Performance Analyst; AI-06 Benchmark Researcher; AI-07 Benchmark Analysts (comparação crítica de referências, sem presumir acesso a conteúdo proprietário); AI-08 Opportunity & Simulation Agent; AI-09 Improvement Strategist.
- ASSESS: diagnóstico e evidências alimentam o Orchestrator; MONITOR: telemetria e indicadores alimentam o Orchestrator/OPTIMIZE. Não criar agentes operacionais nessas duas fases.

**Auditoria do código existente:** `src/lib/agent-orchestration.ts` define `AgentId` com `diagnostic-evidence`, `performance-monitor`, `intervention-design`, `optimization-learning`, `method-intelligence` e `governance-audit`; `PHASE_AGENT` mapeia as quatro fases a papéis e `routeAgentWork` devolve propostas sujeitas a revisão humana. `src/lib/assess-agent-flow.ts` usa `diagnostic-evidence` como origem de handoff para `method-intelligence`. O roteador é determinístico e não invoca LLM nem executa ações. Os nomes `diagnostic-evidence` e `performance-monitor` conflitam semanticamente com a fronteira aprovada se interpretados como agentes operacionais; devem ser migrados para serviços/adaptadores não-agentes sem quebrar contratos existentes.

**Backlog e gates (não concluídos):**
- [ ] Fase A — inventariar todos os usos de `AgentId`, `PHASE_AGENT`, handoffs, endpoints e testes; definir matriz de compatibilidade e versionamento.
- [ ] Fase B — separar `CapabilitySource` (ASSESS/MONITOR), `TransversalService` (Orchestrator/Inteligência Metodológica/governança) e `OperationalAgent` (EXECUTE/OPTIMIZE), com contratos tipados, fail-closed e sem acesso cruzado a tenants.
- [ ] Fase C — migrar roteamento e handoffs sem perder rastreabilidade de evidências, autorização F1, CSRF, concorrência, auditoria e revisão humana; não transformar monitoramento em agente.
- [ ] Fase D — testes unitários, integração PostgreSQL 16 e HTTP NextDrop, regressão de autorização e CI no HEAD; validar escolhas metodológicas incluindo não usar ferramenta formal.
- [ ] Fase E — homologação funcional/visual, avaliação humana e aceite formal antes de qualquer merge/publicação.

**Critério de aceite arquitetural:** nenhum agente operacional é criado/acionado em ASSESS ou MONITOR; Orchestrator justifica escolha de métodos/agentes; intervenções requerem revisão humana; toda decisão mantém evidência, tenant, ator, versão e auditoria; casos NextDrop são identificados como simulados. Este registro é decisão de arquitetura e planejamento, não evidência de implantação.

## PRISMA Maturity Radar — continuação

Implementação candidata na branch feature/prisma-maturity-radar; consulte a [matriz de rastreabilidade](assess/PRISMA-RADAR-RASTREABILIDADE.md). Prioridades restantes: calibração e portão M01/Auth0 real, fechamento dos critérios parciais e aceite antes de release. Sem merge ou publicação automática.


## Candidato consolidado de produção

Branch `release/evolve-integracao`. Base PRISMA/AI-02 e planos Excel combinada com os guias, produtos, biblioteca pública e fundação vigentes. Os módulos incompletos não devem ser ativados por esta consolidação. A [auditoria e o plano de liberação](release/EVOLVE-CONSOLIDACAO-2026-12-10.md) registram a decisão para cada linha de trabalho e as etapas de backup, homologação, rollback e pós-publicação. O aceite exige uso de Auth0 e PostgreSQL reais em duas organizações, calibração do PRISMA e testes de recuperação. Sem promoção antes de todos os portões.
