# EVOLVE | Propostas supervisionadas A3

Candidato isolado à homologação, sobre a main `b2491ad70e995bf36773074763105989370928ed`. Não é uma publicação nem um aceite de produção.

## O que pode ser revisado

1. Em **Agentes → Propostas · Revisão humana**, selecione um objetivo autorizado e informe referências de evidências ativas.
2. Registre a proposta. O sistema apresenta a recomendação, os agentes pertinentes, as alternativas descartadas e o identificador para consulta.
3. Consulte e registre uma decisão humana: aprovar a proposta, rejeitá-la ou solicitar novas evidências. Quando estas chegarem, gere nova proposta. Aprovar registra somente a decisão metodológica: **não autoriza a execução**.
4. A criação e a revisão gravam seus eventos de auditoria na mesma transação da mudança. O identificador da proposta liga os eventos; a versão evita aplicar duas decisões concorrentes. A API exige sessão, acesso ao objetivo e escopo de organização. Antes da aprovação, ela volta a verificar as evidências.
5. ASSESS e MONITOR fornecem contexto; agentes operacionais continuam restritos a EXECUTE e OPTIMIZE. A seleção metodológica desta entrega é determinística; não há LLM nem chamadas a agentes vivos.

## Subir um ambiente de teste

- Use um PostgreSQL descartável com migrações e dados sintéticos. Provisione as migrações ASSESS e F1, a migração compartilhada F3–F6 e, em seguida, `docs/architecture/evolve-a3-proposals-migration.sql`. Veja `.github/workflows/assess-postgres.yml` para a ordem de teste.
- Use uma função de execução não proprietária e sem BYPASSRLS. Em produção as permissões devem ser revisadas separadamente. O arquivo de permissões em `tests/sql/evolve-a3-fixtures.sql` destina-se apenas ao banco descartável. Não dê ao runtime UPDATE ou DELETE na tabela de auditoria.
- Mantenha `EVOLVE_AGENT_DECISION_HTTP_ENABLED` desativada em ambientes não homologados. No ambiente isolado escolhido, configure `ASSESS_REVIEW_DATABASE_URL`, a origem HTTPS exata em `ASSESS_REVIEW_ALLOWED_ORIGIN` e o Auth0 autorizado para esse ambiente. Nunca ative as variáveis de simulação de Auth0 em staging autenticado ou produção.
- Execute `npm install`, `npm run typecheck`, `npm run lint`, `npm run test:methods`, `npm run test:navigation` e `npm run build`. O workflow descartável cobre migrações, os testes PostgreSQL e o teste de HTTP NextDrop com Auth0 simulado. O mock não representa autenticação operacional real.

## Pendente para aceite operacional

- Verificar login, revogação e isolamentos com Auth0 real, usuários de duas organizações, domínio HTTPS e banco isolado de staging. Evidência do ambiente descartável não substitui este aceite.
- Rever permissões e configurar observabilidade, recuperação e responsáveis operacionais no ambiente alvo. A ampliação diagnóstica do [PR #89](https://github.com/4L3xSGS/csc-evolve/pull/89) passou no CI, mas não encerra os oito gates do [PR #75](https://github.com/4L3xSGS/csc-evolve/pull/75). Seu branch divergiu da main (90 commits à frente e 168 atrás no ponto verificado); reconciliar os modelos de evidência e autorização, sem puxar o branch inteiro, continua pendente.
- Separar a homologação da publicação. Não autorizar execução autônoma, merge, deploy ou migração em produção por inferência.

## Aplicar o patch

Parta do commit `b2491ad70e995bf36773074763105989370928ed` em uma branch isolada. Antes de aplicar, rode `git apply --check --index EVOLVE-A3.patch`. Depois, `git apply --index EVOLVE-A3.patch`, rode os testes e revise as diferenças. O ZIP também contém todos os arquivos de código da versão candidata e pode ser aberto sem clonar o repositório.
