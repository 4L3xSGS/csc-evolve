# Roadmap EVOLVE

## Posição em 9 de dezembro de 2026

A base de integração conferida é [`b2491ad`](https://github.com/4L3xSGS/csc-evolve/commit/b2491ad70e995bf36773074763105989370928ed). O primeiro objetivo é demonstrar um ciclo rastreável do NextDrop em homologação. O Manual Mestre contém o histórico de decisões e os critérios completos de aceite.

| Frente | Evidência conferida | Limite ou dependência |
| --- | --- | --- |
| Portal, jornada e contratos | [#77](https://github.com/4L3xSGS/csc-evolve/pull/77), [#80](https://github.com/4L3xSGS/csc-evolve/pull/80), [#81](https://github.com/4L3xSGS/csc-evolve/pull/81), [#84](https://github.com/4L3xSGS/csc-evolve/pull/84) e [#85](https://github.com/4L3xSGS/csc-evolve/pull/85) integrados. No #85 passaram CI [42900962577](https://github.com/4L3xSGS/csc-evolve/actions/runs/42900962577), PostgreSQL [42900962801](https://github.com/4L3xSGS/csc-evolve/actions/runs/42900962801) e navegador [42900962738](https://github.com/4L3xSGS/csc-evolve/actions/runs/42900962738). | 12 produtos e 34 guias de referência. As oito prévias Assess do caso não comprovam oito fluxos operacionais. |
| Biblioteca | A base contém o [catálogo e os serviços documentais](library/DOCUMENT_SERVICE_V2_4.md). O consolidado v2.5–v3.2 está aberto no [#69](https://github.com/4L3xSGS/csc-evolve/pull/69). | Completar o percurso autenticado de documentos e versões, acesso por organização e recuperação de fontes com permissões e citações. |
| F1 e revisão | [#75](https://github.com/4L3xSGS/csc-evolve/pull/75) e [#87](https://github.com/4L3xSGS/csc-evolve/pull/87) em aberto. No [#89](https://github.com/4L3xSGS/csc-evolve/pull/89), `32a6c2f`, passaram CI [43114105314](https://github.com/4L3xSGS/csc-evolve/actions/runs/43114105314), integração [43114105315](https://github.com/4L3xSGS/csc-evolve/actions/runs/43114105315) e diagnóstico isolado PostgreSQL 16 [43114105360](https://github.com/4L3xSGS/csc-evolve/actions/runs/43114105360). | Testes de branch e diagnóstico isolado. A homologação F1 com identidade real e duas organizações em staging continua pendente. |
| Métodos e orquestração | [#86](https://github.com/4L3xSGS/csc-evolve/pull/86) documenta a explicação por regras. No [#88](https://github.com/4L3xSGS/csc-evolve/pull/88), `dff2105`, passaram CI [42938568951](https://github.com/4L3xSGS/csc-evolve/actions/runs/42938568951) e PostgreSQL [42938568986](https://github.com/4L3xSGS/csc-evolve/actions/runs/42938568986). Os dois PRs estão em rascunho. | Aprovar uma proposta é uma decisão humana. Execução de uma intervenção exige alçada própria. |
| A3 e pilotos de Execute | [#90](https://github.com/4L3xSGS/csc-evolve/pull/90) em rascunho, `78b75f8`. CI [48053822781](https://github.com/4L3xSGS/csc-evolve/actions/runs/48053822781) e PostgreSQL [48053822955](https://github.com/4L3xSGS/csc-evolve/actions/runs/48053822955) aprovados. A3 versiona propostas e decisões. O Designer propõe o desenho. O Reviewer aponta fonte principal e lacunas por etapa. | Modelo local e caso sintético. Validar atribuição das fontes e qualidade em processos variados. |
| Implementation Planner | [#91](https://github.com/4L3xSGS/csc-evolve/pull/91) em rascunho sobre a branch do #90, `a8ff101`. CI de push [48057172239](https://github.com/4L3xSGS/csc-evolve/actions/runs/48057172239) aprovado. Ensaio local registrado com modelo e PostgreSQL 16. | O Planner elabora um rascunho após parecer e aprovação humana. O resultado local de PostgreSQL e o CI de push têm escopos diferentes. |
| Maturidade | [PRISMA EVOLVE](assess/PRISMA-EVOLVE.md), proposta para o entregável A03, com rubricas e matriz de gestão × inteligência. | Piloto de calibração, regras por eixo e aceite metodológico pendentes. A3, acima, designa a frente técnica de orquestração e revisão. |

## Marcos de desenvolvimento

| Marco | Frente | Entrega e condição de aceite |
| --- | --- | --- |
| M01 · F1 e F7 | Fundação e homologação | Delimitar um candidato com os deltas necessários dos PRs #75, #69, #90 e #91. Em staging, testar login Auth0 real, duas organizações, revogação, persistência, concorrência, auditoria e restauração. |
| M02 · F2 | Assess | Começar com A01 e A08 para provar o vínculo entre diagnóstico e evidência. Completar A01–A08 com versão, fontes, decisão humana e exportação. Calibrar o PRISMA antes de adotá-lo em A03. |
| M03 · F3 | Execute | Vincular diagnóstico, desenho TO-BE e iniciativa. Registrar o parecer, a decisão sobre a proposta e o aceite do plano. Entregar ao Monitor a linha de base e o critério de aceite. |
| M04 · F4 | Monitor | Reproduzir um indicador com fórmula, fonte, janela e denominador comparáveis. Distinguir benefício estimado, observado e validado. |
| M05 · F5 | Optimize | Rastrear um desvio até a recomendação, decisão e novo caso ou iniciativa. Testar a ligação com a evidência antes de ampliar benchmarking e recuperação de conhecimento. |
| M06 · F6 | Jornada evolutiva | Validar rubricas, limites de delegação e condições de parada e reversão. Escolher o nível-alvo de acordo com risco e benefício. |
| M07 · F7 | Piloto e release | Demonstrar o ciclo completo em um processo, um indicador e uma intervenção. Registrar evidências funcionais, segurança, recuperação, experiência em celular e desktop, aceite e autorização de publicação. |

**Primeiro teste de ponta a ponta.** Seguir uma evidência de SLA de A+B até a proposta, o parecer, a decisão humana e o plano consultável na auditoria. Depois, ligar a iniciativa a uma medição e a um novo caso. No cenário, 86% e a meta de 95% se referem a A+B. Com 4.500 pedidos/dia, a diferença equivale a cerca de 405 entregas no prazo por dia. A capacidade declarada de 1.200 pacotes/hora requer confirmação da unidade e do recorte. [Premissas do NextDrop](reference-cases/README.md)

**Decisões de escopo.** A execução usa agentes nativos do EVOLVE. Pipefy foi retirado do escopo. O POD permanece independente e sua integração está adiada. Ampliação do catálogo de agentes e autonomia vêm depois da demonstração do primeiro ciclo. A autorização de publicação segue o [controle de release](architecture/CONTROLLED_RELEASE_STRATEGY.md).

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

## Histórico do planejamento inicial

Os itens abaixo registram o plano das primeiras versões do portal. O quadro de 09/12/2026, no início deste arquivo, contém o estado das frentes e as dependências atuais.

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
- ~~Integração Pipefy GraphQL~~ (retirada do escopo em 19/10/2026). A gestão de segredos permanece aplicável.
- [ ] Cadastro de processos, diagnósticos e iniciativas
- [ ] Indicadores reais e trilha de auditoria
- [ ] Testes Vitest e Playwright

## v0.3 — Inteligência e escala
- [ ] Camada de IA desacoplada, governança e observabilidade
- [ ] Orquestração e recomendações assistidas
- [ ] Evolução progressiva de autonomia com aprovação humana

> Itens de v0.2/v0.3 são planejamento, não funcionalidades implementadas.
