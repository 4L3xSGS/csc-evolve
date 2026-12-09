# EVOLVE

O EVOLVE organiza a melhoria contínua em quatro macrocapacidades. Assess delimita o problema e reúne evidências. Execute transforma a intervenção aprovada em desenho e plano. Monitor acompanha o que mudou. Optimize usa os resultados para recomendar ajustes e abrir um novo ciclo. O motor metodológico articula **Evaluate, Value, Orchestrate, Learn, Validate e Expand**.

## Estado em 9 de dezembro de 2026

| Frente | O que já pode ser consultado | Próximo aceite |
| --- | --- | --- |
| Portal e método | A `main` em `b2491ad` contém a jornada com 12 produtos, 34 guias, a arquitetura ponta a ponta e o caso fictício NextDrop. | Preencher os entregáveis do Assess com dados persistidos, fontes e revisão. |
| Fundação | Há contratos, migrações PostgreSQL, controles por organização e objetivo e rotas de revisão e ciclo protegidas por configuração. | Homologar login real com Auth0, segregação e revogação em staging com duas organizações. |
| Agentes | A3, Process Designer e Quality Reviewer estão no [#90](https://github.com/4L3xSGS/csc-evolve/pull/90). O Implementation Planner está no [#91](https://github.com/4L3xSGS/csc-evolve/pull/91), que depende do anterior. Ambos estão em rascunho. | Validar a qualidade em mais casos e testar um ciclo completo com decisão humana. |
| Maturidade | O PRISMA é uma proposta de avaliação do Assess (A03). O catálogo v0.3 e as duas réguas têm documentação para calibração. | Comparar dois avaliadores em processos distintos e aprovar as regras antes de integrá-las ao produto. |

**Documentação:** [roadmap e evidências](docs/ROADMAP.md) · [PRISMA EVOLVE](docs/assess/PRISMA-EVOLVE.md) · [caso NextDrop](docs/reference-cases/README.md).

## Arquitetura e decisões

O portal usa Next.js, React e TypeScript. Os agentes operacionais previstos pertencem a Execute e Optimize. Assess fornece diagnósticos e Monitor fornece indicadores. O Orchestrator coordena propostas e a Inteligência Metodológica justifica a escolha de métodos a partir do objetivo, das evidências, da maturidade e das restrições. O catálogo admite combinar métodos ou dispensar uma técnica formal. A revisão humana registra a decisão e sua alçada. [Decisões de arquitetura](docs/architecture/METHOD_INTELLIGENCE_ENGINE.md)

## Executar o portal localmente

Com Node.js 22 e npm, execute:

```bash
npm install
npm run dev
```

O portal local abre em `http://localhost:3000`. A jornada fica em `/jornada` e o exemplo de diagnóstico em `/casos/nextdrop`.

```bash
npm run typecheck
npm run lint
npm run test:navigation
npm run build
```

As verificações de persistência e identidade exigem a configuração específica do ambiente. O roadmap identifica o que foi testado em GitHub Actions e o que ainda depende de staging. [Integração autenticada](docs/AUTHENTICATED_INTEGRATION.md) · [Homologação em staging](docs/STAGING_READINESS.md)

## Integração e publicação

As alterações seguem por pull request. A publicação em produção depende de autorização específica quando a integração puder acionar a Vercel. Use dados sintéticos no piloto NextDrop. [Estratégia de publicação controlada](docs/architecture/CONTROLLED_RELEASE_STRATEGY.md)
