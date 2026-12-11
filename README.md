# EVOLVE

Portal conceitual para transformação contínua de processos, operações e geração de valor.

## Visão

O EVOLVE articula quatro etapas: **Assess → Execute → Monitor → Optimize**. A metodologia EVOLVE está representada por **Evaluate, Value, Orchestrate, Learn, Validate e Expand**. A jornada de maturidade progride por **Automatizado → Inteligente → Autônomo**.

> Esta entrega mantém a demonstração disponível e adiciona a revisão humana de propostas A3 em ambiente isolado. O acesso operacional continua desativado por padrão. Veja [a entrega A3 e o roteiro de homologação](docs/architecture/EVOLVE_A3_ENTREGA.md) antes de configurar Auth0 ou PostgreSQL.

## Stack

- Next.js (App Router), React e TypeScript
- Tailwind CSS e Lucide
- GitHub Actions para validação de tipos, lint e build

## Ambientes e release

A versão oficial está associada à branch `main`. Este repositório separa a **demonstração pública**, que usa dados ilustrativos, do **candidato de integração**, que reúne código ainda sujeito a aceite, e da **produção autenticada**, que exige configuração e validação próprias.

- [Roteiro da release e rollback](docs/release/EVOLVE-CONSOLIDACAO-2026-12-10.md)
- [PRISMA no Assess](docs/assess/PRISMA-EVOLVE.md) e [homologação real](docs/assess/PRISMA-HOMOLOGACAO-REAL.md)
- [Rastreabilidade dos 30 critérios](docs/assess/PRISMA-RADAR-RASTREABILIDADE.md)

Não habilite o acesso operacional, nem use segredos ou dados reais em uma prévia, até fechar os requisitos de autenticação, autorização, isolamento e segurança. Preview READY não é aceite de release.

## Executar localmente

Requisitos: Node.js 22 e npm.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

Para validação:

```bash
npm run typecheck
npm run lint
npm run build
```

## Organização

- `src/app/page.tsx`: interface inicial e jornada de transformação
- `src/app/globals.css`: estilos globais
- `src/app/layout.tsx`: layout e metadados
- `docs/ROADMAP.md`: entregas e pendências
- `.github/workflows/ci.yml`: pipeline de verificação

## Evolução prevista

Consultar [roadmap](docs/ROADMAP.md). A integração produtiva com Pipefy, o uso de dados reais, a ativação de agentes e o aceite operacional permanecem fora desta entrega.

## Governança e identidade

A interface utiliza uma identidade visual conceitual do EVOLVE. Logos oficiais de terceiros não foram incluídos no código; uso e publicação devem observar autorizações e diretrizes de marca.
