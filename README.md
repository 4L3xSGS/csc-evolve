# EVOLVE

Portal conceitual para transformação contínua de processos, operações e geração de valor.

## Visão

O EVOLVE articula quatro etapas: **Assess → Execute → Monitor → Optimize**. A metodologia EVOLVE está representada por **Evaluate, Value, Orchestrate, Learn, Validate e Expand**. A jornada de maturidade progride por **Automatizado → Inteligente → Autônomo**.

> Esta entrega mantém a demonstração disponível e adiciona a revisão humana de propostas A3 em ambiente isolado. O acesso operacional continua desativado por padrão. Veja [a entrega A3 e o roteiro de homologação](docs/architecture/EVOLVE_A3_ENTREGA.md) antes de configurar Auth0 ou PostgreSQL.

## Stack

- Next.js (App Router), React e TypeScript
- Tailwind CSS e Lucide
- GitHub Actions para validação de tipos, lint e build

## Publicar uma prévia gratuita na Vercel (v0.6)

1. Acesse https://vercel.com/new e autentique-se com a conta GitHub que tem acesso ao repositório privado `4L3xSGS/csc-evolve`.
2. Escolha **Add New → Project** e importe `4L3xSGS/csc-evolve`. Se não aparecer, autorize a Vercel a acessar esse repositório nas permissões da integração GitHub.
3. Confira **Framework Preset: Next.js**, **Root Directory: ./** e branch de produção **main**. Não são necessárias variáveis de ambiente para o protótipo atual.
4. Confirme as condições do plano gratuito **Hobby**, inclusive suas limitações de uso, e selecione **Deploy**.
5. Após a implantação bem-sucedida, copie o endereço fornecido pela Vercel. Teste `/`, `/jornada`, `/operacoes`, `/operacoes/processos` e `/operacoes/iniciativas`.
6. Configure proteção de acesso à prévia, se disponível em seu plano. Sem autenticação implementada, não insira dados reais ou confidenciais e não compartilhe o endereço publicamente.

**Atenção:** integrar o GitHub à Vercel e autorizar a implantação requer ação do titular das contas. Este README não publica o projeto automaticamente. A disponibilidade de controles de proteção e os termos do plano devem ser verificados na Vercel.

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
