# EVOLVE — Biblioteca v2.8: segurança de listagem e recuperação de órfãos
## Entrega
listAccessibleDocuments filtra documentos confidenciais no servidor após consulta por tenant. reconcileOrphanedLibraryObjects fornece rotina de reconciliação conservadora, com retenção mínima de uma hora e verificação de referência de metadados antes de remover objetos.
## Limitações
A listagem pós-filtro pode retornar menos resultados que o limite solicitado; paginação SQL com política de confidencialidade deve ser implementada. A verificação de órfãos precisa de consistência com gravações concorrentes e fonte confiável para candidatos; a função não constitui agendamento de limpeza. Ainda não existem endpoints autenticados, driver PostgreSQL, armazenamento físico ou testes de integração.
## Próximos passos
Implementar adaptadores concretos com credenciais seguras, paginação autorizada no banco, verificação de concorrência de limpeza, observabilidade e testes de integração.
