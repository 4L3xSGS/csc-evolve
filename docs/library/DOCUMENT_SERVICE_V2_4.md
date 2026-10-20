# EVOLVE — Biblioteca v2.4: serviço de versões documentais
## Entrega
Serviço de aplicação para upload de novas versões e download de versões existentes, com validação de tenant, permissão de escrita, confidencialidade na leitura, consulta de metadados confiáveis, verificação de integridade e limpeza compensatória de objetos quando o registro da versão falha.
## Limitações
Este módulo é um contrato de serviço, não endpoints HTTP. Não há provedor físico conectado, autenticação de sessão, scanner de malware, transação distribuída entre banco e storage, fila de limpeza de órfãos, nem consulta de auditoria de downloads. O upload inicial de um documento ainda não está implementado: a operação pressupõe metadados previamente registrados e cria a versão N+1. Não expor esse serviço diretamente ao navegador.
## Próxima etapa
Implementar DocumentVersionReader no PostgreSQL, tratar criação atômica do primeiro documento com arquivo, desenvolver adapter real de armazenamento, sessão autenticada e APIs, testes funcionais e integração E2E.
