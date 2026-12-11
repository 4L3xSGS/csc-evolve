# EVOLVE · piloto Process Designer no NextDrop

## Escopo
- Piloto de Execute, exclusivamente para os três trechos fictícios versionados de NextDrop. Assess e Monitor seguem como fontes de contexto e indicadores, sem agentes operacionais.
- Em **Agentes → Propostas de orquestração → Gerar proposta NextDrop**, uma sessão com o papel atribuído em F1 solicita um desenho TO-BE. Nenhum texto digitado, usuário, tenant ou dado do banco é enviado ao modelo. A API confere acesso ao objetivo e às referências antes da geração, e novamente antes de gravar.
- A IA local sugere etapas, checagens e limitação. O servidor aceita apenas o contrato estruturado e converte números de fontes em identificadores, títulos e trechos cadastrados. Isso comprova a existência da fonte, não que cada afirmação do modelo seja sustentada por ela: a revisão humana continua essencial.
- A proposta tem ID e versão persistidos, com auditoria de criação e decisão. Aprovar não dispara integração, publicação, mudança operacional ou gasto. Sem modelo ou com resposta inválida não há gravação nem resposta ilustrativa substituta.

## Reproduzir em ambiente descartável
1. Aplique em PostgreSQL de teste as migrações e fixtures de ASSESS, F1, F3–F6 e A3, na ordem de `.github/workflows/assess-postgres.yml`, e depois `tests/sql/nextdrop-process-designer-fixtures.sql`. Suba o app em origem local HTTPS; use role sem privilégio de dono do banco. Mock Auth0 só para testes isolados.
2. Obtenha o [GGUF oficial Qwen 2.5 1.5B Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/blob/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf). SHA-256 do arquivo usado: `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`. O arquivo de pesos não acompanha o patch.
3. Instale a dependência isolada com `npm ci --prefix tools/process-designer`. Rode `EVOLVE_PROCESS_DESIGNER_GGUF=/caminho/modelo.gguf EVOLVE_PROCESS_DESIGNER_MODEL=qwen2.5-1.5b-instruct npm --prefix tools/process-designer start`. O adaptador roda em CPU, escuta apenas em 127.0.0.1 e não depende de chave de API ou provedor pago.
4. Configure no Next.js de teste `EVOLVE_AGENT_DECISION_HTTP_ENABLED=true`, `EVOLVE_PROCESS_DESIGNER_PILOT_ENABLED=true`, `EVOLVE_PROCESS_DESIGNER_LOCAL_PORT=3226`, `EVOLVE_PROCESS_DESIGNER_MODEL=qwen2.5-1.5b-instruct` e as variáveis de banco e origem A3. Use a mesma porta e modelo nos dois processos. Ambas as flags desligadas por padrão.
5. Valide com `npm run test:methods`. Para integração rode `EVOLVE_PD_TEST_MODE=real node --test tests/integration/nextdrop-process-designer-http.pg.test.mjs` com `PG_ADMIN_URL`, `EVOLVE_HTTP_TEST_BASE`, `ASSESS_REVIEW_ALLOWED_ORIGIN` e o modelo configurados. Sem `EVOLVE_PD_TEST_MODE=real`, o teste espera o modelo local desligado (retorno 503 e nenhuma gravação).

## Próximos critérios
- Base para desenvolver especialistas em ambientes isolados: contrato de entrada/saída, evidências por etapa, revisão/auditoria e nenhum efeito operacional.
- Antes de liberar a clientes: curadoria e avaliação em casos variados, análise humana de cada afirmação versus fonte, medição de qualidade/latência, limites por organização e custo, gestão de ameaças e monitoramento. Homologar login Auth0 real, isolamento em pelo menos duas organizações e revogação em staging. A infraestrutura local de homologação não é uma arquitetura de implantação em produção e não deve receber dados reais.
