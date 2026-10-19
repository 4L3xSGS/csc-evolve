# EVOLVE AI — armazenamento de revisões (adaptador de testes)

Foi adicionado InMemoryReviewStore para simular criação, consulta com escopo de tenant e decisão sobre propostas Execute/Optimize.

**Não utilizar em produção:** o armazenamento é volátil, não fornece transações, auditoria imutável, controle de concorrência, autorização do revisor nem autenticação. A decisão recebe identidade declarada pelo chamador, portanto só pode ser invocada após validação server-side.

Próximo incremento: adaptador persistente transacional, identidade verificada e trilha de auditoria com testes comportamentais e de concorrência. Nenhuma execução externa é habilitada.
