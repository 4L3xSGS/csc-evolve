# EVOLVE AI — Approval Gate

O fluxo de revisão é uma função pura que recebe uma proposta e registra decisão aprovada ou rejeitada. Impede autorrevisão e segunda decisão no mesmo registro. Aprovação não implica execução.

**Limites:** não existe persistência, autenticação integrada, validação da função do revisor, assinatura criptográfica, bloqueio de concorrência nem executor de ações. O identificador de revisor fornecido pelo chamador não é identidade verificada; integrar ao backend antes de produção.

## Próximo gate
- Testes comportamentais e CI (não apenas inspeção estática).
- Persistência transacional e trilha de auditoria imutável.
- Autorização server-side de revisores por tenant.
- Interface de revisão e aprovação.
- Ferramentas operacionais em allowlist, com idempotência e políticas.
