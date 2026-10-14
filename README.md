# Deloitte | EVOLVE

Portal conceitual para transformação contínua de processos, operações e geração de valor.

## Visão

O Deloitte | EVOLVE articula quatro etapas: **Assess → Execute → Monitor → Optimize**. A metodologia EVOLVE está representada por **Evaluate, Value, Orchestrate, Learn, Validate e Expand**. A jornada de maturidade progride por **Automatizado → Inteligente → Autônomo**.

> Estado atual: **v0.1 (interface demonstrativa)**. Os indicadores, produtos e estágios são conteúdo conceitual. Não há conexão com dados de produção, autenticação, Pipefy ou funcionalidades de IA nesta versão.

## Stack

- Next.js (App Router), React e TypeScript
- Tailwind CSS e Lucide
- GitHub Actions para validação de tipos, lint e build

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

Consultar [roadmap](docs/ROADMAP.md). Integrações com Pipefy, autenticação, dados reais e inteligência operacional permanecem planejadas, não implementadas.

## Governança e identidade

A interface utiliza uma identidade visual conceitual do Deloitte | EVOLVE. Logos oficiais de Deloitte e Pipefy não foram incluídos no código; uso e publicação devem observar autorizações e diretrizes de marca.
