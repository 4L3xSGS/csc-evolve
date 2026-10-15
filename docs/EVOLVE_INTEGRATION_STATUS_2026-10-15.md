# CSC EVOLVE — Estado de integração (15/10/2026)

## Base consolidada
- PR #12 (v1.6 Data Foundation & Governance): merged em main. https://github.com/4L3xSGS/csc-evolve/pull/12
- Fundação PostgreSQL, RLS, trilha de auditoria, contratos de identidade e endpoints iniciais conforme documentação da v1.6.
- CI e Data Foundation PostgreSQL aprovados no commit de origem da v1.6; validar novamente qualquer alteração posterior.

## Em desenvolvimento, NÃO integrado à main
- PR #14 (v1.7 Security & Runtime Foundation): draft, sem merge. https://github.com/4L3xSGS/csc-evolve/pull/14
- Branch feat/evolve-authz-runtime-v1-7: boundary de identidade verificada, membership, contexto transacional, verificador OIDC/JWT e testes unitários.
- Não foi encontrada execução de workflow para o último commit consultado da v1.7. Não presumir testes aprovados.

## Gate obrigatório para promover v1.7
1. Reconciliar a branch v1.7 com a main atual (v1.6 sofreu alterações posteriores à criação da branch).
2. Revisar duplicidades entre identity.py/data_access.py/process_api.py da main e os novos módulos da v1.7.
3. Implementar e testar bootstrap de membership com credenciais de privilégio mínimo, sem usar owner de migração.
4. Validar isolamento entre tenants em PostgreSQL real, autorização por recurso, revogação e limpeza do pool.
5. Executar CI e revisão de segurança antes de merge.

## Referências metodológicas
BPM CBOK 4.0 como referência conceitual; método EVOLVE original: Assess, Execute, Monitor, Optimize; Evaluate, Value, Orchestrate, Learn, Validate, Expand. Jornada Automatizado → Inteligente → Autônomo.

## Segurança
Não conectar dados reais de clientes nem tratar os módulos como prontos para produção sem validação do isolamento e da identidade no runtime.
