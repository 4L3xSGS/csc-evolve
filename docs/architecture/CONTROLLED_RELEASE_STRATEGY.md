# EVOLVE — Política proposta de integração e publicação controlada

Status: **proposta; NÃO ativada**. Objetivo: permitir merge de PRs validados em `main` sem atualizar `csc-evolve.vercel.app`.

## Diagnóstico verificado em 09/11/2026
- Projeto Vercel `csc-evolve`, ID `prj_T6naZPMk59LLLhnpQGjbuMTmmm8l`, equipe `team_W8f2rHWRbnzaXaqeOt3pOLhD`.
- Alias público `csc-evolve.vercel.app` apontava para `dpl_7tQDftM56hzk8TSukoXxVBr9AGQt`.
- Há integração GitHub↔Vercel e a política vigente exige não alterar produção sem solicitação.
- A configuração completa da branch de produção NÃO foi verificada pela API disponível. Não presumir que alterar apenas a branch no GitHub seja suficiente.

## Arquitetura recomendada
1. `feature/*` → PR e CI; prévias opcionais.
2. `main` → integração contínua, sem publicação de produção.
3. `release/production` → branch exclusiva de lançamento, protegida contra push e merge não autorizados.
4. Vercel → configurar explicitamente `release/production` como Production Branch e verificar a configuração de fato antes de liberar merges em `main`.
5. Publicação somente mediante solicitação do responsável, após CI, verificação de migrations, homologação, checklist e rollback.

## Procedimento de migração (requer janela de mudança e validação)
- Confirmar no painel Vercel **Project Settings → Environments / Git → Production Branch** (a posição exata depende da interface atual).
- Criar `release/production` apontando ao SHA atualmente publicado, não necessariamente ao HEAD da `main`; conferir SHA do deployment de produção.
- Proteger a branch de release no GitHub e alterar a Production Branch na Vercel.
- Validar que um commit em `main` não cria deployment target=production nem modifica o alias público; validar em teste não destrutivo.
- Documentar rollback, proteção de domínios e responsáveis. Só então permitir merges em `main` sem publicação.
- Não usar apenas `commandForIgnoringBuildStep` como trava de produção: ignorar build não é controle de autorização de release e pode bloquear previews.
- Alternativa: desativar integração Git e publicar exclusivamente por pipeline manual com ambiente protegido, mas exige configuração e credenciais gerenciadas fora do repositório.

## Estado e bloqueios
NENHUMA alteração de projeto Vercel, branch de produção, alias, domínio ou deployment foi feita. NÃO executar merge em `main` antes de verificar o isolamento. PR #77 tem CI #924 verde, mas persistência PostgreSQL/RLS reais ainda não homologadas.
