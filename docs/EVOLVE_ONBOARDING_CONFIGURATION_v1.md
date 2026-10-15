# EVOLVE — Configuração inicial v1 (demonstração)

## Objetivo
Converter a proposta do Manual Mestre do EVOLVE em uma experiência inicial de configuração para o cliente. Rota: `/operacoes/configuracao`.

## Funcionalidades implementadas
- Organização, setor, objetivo estratégico, patrocinador e responsável pela governança.
- Cadastro local de áreas e cargos responsáveis, com inclusão e exclusão.
- Seis perfis de referência e suas responsabilidades.
- Definição de processo piloto e indicador de preenchimento.
- Salvar rascunho **apenas em localStorage** no navegador e restaurar o exemplo.
- Dados iniciais: Empresa Exemplo S.A. (fictícia), setor Indústria.

## Limites obrigatórios de comunicação
**É uma demonstração isolada, não um onboarding corporativo operacional.**
Não há login, RBAC efetivo, banco, API, integração ao catálogo de processos, importação de documentos, indicadores ou isolamento multiempresa. O navegador pode manter o rascunho local; não inserir dados pessoais reais, credenciais ou informação confidencial. A demonstração não comprova entrega da solução integral.

## Critérios de aceite para versão corporativa futura
1. Autenticação corporativa e autorização por tenant/área/processo; perfis com aprovação por alçada.
2. Persistência transacional auditável; exclusão e retenção de dados; backups.
3. Integração do onboarding com inventário hierárquico e fichas de processos.
4. Biblioteca documental com controle de versão, proveniência, confidencialidade e permissões.
5. Indicadores com fórmula, baseline, metas e histórico.
6. Testes de isolamento entre organizações e proteção de dados.
7. Validação dos dados e governança pelo responsável do cliente.

## Testes manuais
- Acessar a rota; verificar dados da Empresa Exemplo.
- Editar objetivo, área e piloto; salvar; recarregar; confirmar persistência local.
- Restaurar exemplo; recarregar; confirmar padrão.
- Verificar que não há transmissão ao servidor nem afirmação de permissão efetiva.

Referência de produto: Manual Mestre EVOLVE v1.0, salvo no Google Drive.
