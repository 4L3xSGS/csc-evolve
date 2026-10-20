# EVOLVE — Biblioteca v2.3: interface de armazenamento privado
## Implementado
Contrato PrivateObjectStorage, validação de tamanho e tipo, assinatura PDF, hash SHA-256, chave opaca por tenant, armazenamento e leitura com verificação de integridade.
## Limites de segurança
A função retrievePrivateFile pressupõe autorização prévia de acesso ao documento e versão confiável: não chamar diretamente de endpoints. O nome do arquivo não participa da chave. A checagem de assinatura PDF é mínima e não substitui scanner de malware. O armazenamento concreto (S3/R2/Blob), endpoints de upload/download, autenticação, quotas, retenção, reversão transacional e migrações aplicadas não foram implementados.
## Próxima etapa
Implementar adapter de storage com credenciais de servidor, serviço transacional que relacione upload a versão documental e auditoria, testes de integração e políticas de autorização por documento.
