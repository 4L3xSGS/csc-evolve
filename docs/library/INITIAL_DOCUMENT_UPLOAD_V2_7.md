# EVOLVE v2.7 — Cadastro inicial com arquivo

O serviço createDocumentWithFile armazena o objeto privado e registra documento, versão inicial e auditoria na mesma transação PostgreSQL. Se a transação falhar, tenta remover o objeto privado. Falha na remoção exige reconciliação de órfãos.

Não é uma transação distribuída com o storage; não há endpoint HTTP, autenticação de sessão, integração de driver ou provedor físico, varredura antimalware ou teste E2E. Não usar em produção até validar essas dependências.
