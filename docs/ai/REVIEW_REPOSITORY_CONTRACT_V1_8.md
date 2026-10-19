# EVOLVE AI — Contrato para aprovação persistente

Introduzido o contrato assíncrono ReviewRepository e o serviço ReviewService para submissão e revisão, recebendo uma identidade previamente verificada pelo backend.

## Garantias no serviço
- Permissões distintas para criar e revisar propostas.
- Tenant e usuário derivados do principal autenticado (não do payload).
- Revisor obtido do principal, não de campos do modelo.
- Aprovação não executa ações.

## Obrigações da implementação de banco
- Persistência transacional com chave (tenant_id, review_id).
- decidePending deve ser operação atômica com estado esperado pending_review e impedir autoaprovação comparando proposer_id e reviewer_id.
- Registrar auditoria imutável com ator, data, transição e correlação na mesma transação.
- Tratar concorrência, idempotência, retenção, exclusão e controle de acesso.
- Adicionar migrações, integração com provedor real de identidade e testes com banco antes de habilitar endpoints.

**Estado:** contrato de persistência, não adaptador PostgreSQL implementado. Não foi conectado ao portal nem ao Pipefy.
