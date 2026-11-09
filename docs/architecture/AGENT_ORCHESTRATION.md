# EVOLVE — Orquestração supervisionada de agentes (marco inicial)

Referência: Manual Mestre EVOLVE no Google Drive. Esta especificação é incremental e não representa integração com modelos de IA ou execução de agentes em produção.

## Contrato implementado
`src/lib/agent-orchestration.ts` define uma rota determinística por fase e tenant, sem executar ações. Assess encaminha para diagnóstico/evidências e inteligência metodológica; Execute para desenho de intervenção; Monitor para acompanhamento de desempenho; Optimize para aprendizado. Governança/auditoria participa de todas as rotas. Identificadores, objetivo, fase e referências de evidências são validados antes do encaminhamento. A resposta exige revisão humana inclusive quando uma aprovação prévia é informada.

## Fronteiras e critérios de aceite
- O roteador não acessa dados de tenants, não invoca LLMs e não executa mudanças externas.
- Os agentes são responsabilidades arquiteturais, não serviços operacionais já implantados.
- O próximo marco deve implementar testes executáveis, controles de autorização reais, trilha de auditoria e contrato de handoff com evidências verificáveis.
- Nenhuma chamada de modelo, integração com banco, custo, publicação automática ou decisão autônoma é autorizada por este marco.
- Antes de merge: CI verde no HEAD, revisão de segurança, compatibilidade e registro no Manual Mestre.

## Rastreabilidade
Manual Mestre: seção “EVOLVE — REGISTRO DE EVOLUÇÃO E DIRETRIZ DOS AGENTES DE IA / 09-11-2026”.
