# PRISMA Maturity Radar: rastreabilidade e portões de homologação

Referência: [especificação v1.0](https://chatgpt.com/share/6b1b4c6b-8520-83e9-b9c0-aff0c0076d3d), [Manual Mestre](https://docs.google.com/document/d/1x019AsvUf7w49HdZAbRgPK0GIIh9vdl_zjRhsMN0Eaw/edit) e auditoria do PR #96. Esta matriz distingue evidência técnica de aceite de produto. Um teste automatizado de bancada não comprova que uma organização consiga homologar o produto em staging.

## Consolidação metodológica

O mínimo do piloto #95 é um limite conservador de estágio; a média do #96 descreve o perfil dimensional numérico da especificação. As notas [0, 3, 6] dão média 3, não apagam a lacuna 0 e não declaram estágio 3. Não migrar os resultados do #95. O cálculo candidato `1.0-draft` usa pesos iguais na dimensão e no IMP. Nulos não são zeros; NE, pendente e contradição não entram na média e reduzem a cobertura; só NA justificado e aprovado sai do denominador de cobertura. Um eixo todo NA não tem nota nem cobertura. O IMP definitivo exige quatro dimensões plenamente cobertas e revisão independente. Não converter em A/B. O catálogo do pilar Processos continua em v0.3, com 84 âncoras e as mesmas descrições.

Antes de ativar a versão em homologação de método: escolher um processo manual e um automatizado; registrar recorte, amostra e fontes autorizadas; dois avaliadores pontuam independentemente; medir concordância exata, divergência de dois ou mais níveis e tratamento NE/NA; preservar resultados individuais, consenso e mudança proposta; repetir os mesmos casos; obter aceite explícito de critérios aplicáveis, evidência mínima, pesos, cobertura e NA. Não inferir maturidade de gestão da automação do processo. Esta etapa não foi substituída por NextDrop fictício.

### Conferência de duas avaliações

No histórico, **Calibração entre avaliadores** compara duas avaliações do mesmo processo, versão, recorte e período. O servidor exige dois autores distintos e verifica as referências ativas no mesmo objetivo autorizado. Uma nota que perdeu suporte bloqueia a conferência. Os registros originais ficam intactos. A resposta omite a identidade dos autores, os textos das justificativas e as referências das fontes.

A concordância descritiva divide o número de notas iguais pela quantidade de critérios com duas notas numéricas. Zero é uma nota válida. Sem pares numéricos, a taxa fica indisponível. O painel detalha diferenças absolutas de dois níveis ou mais, estados divergentes, casos envolvendo NE ou NA e notas baseadas em referências diferentes. O cálculo não define aprovação nem consenso e não altera o IMP. Em **Entregas e revisão → Calibração**, o responsável registra o tipo de processo, universo, amostra, decisão por divergência, fundamento e ajuste sugerido de âncora. A repetição exige duas novas avaliações posteriores ao consenso para o mesmo recorte e amostra. O histórico preserva as notas originais. Os testes com dois tipos de caso sintético verificam o fluxo. Ainda cabe à equipe comprovar independência, equivalência da amostra e aceite das regras em casos reais.

A página de [entregas e revisão](../release/EVOLVE-ENTREGAS-2026-12-15.md) documenta a geração de A03 e seu vínculo com o radar. Uma mudança em fontes, revisão ou versão de metas invalida o conteúdo anterior para aprovação e exportação. O envio a AI-02 mantém as restrições do piloto NextDrop.

## Integração entregue na branch

Assess → A03 Perfil de maturidade → Radar. O indicador aprovado permite abrir o Plano de ação de melhorias. Cada proposta registra a dor, ação, benefício esperado, benefício adicional opcional e uma frente principal; liga a avaliação imutável ao critério, à justificativa e a um registro ativo e único de evidência do mesmo caso. O avaliador pode abrir os detalhes por eixo, comparar períodos compatíveis, revisar metas versionadas e consultar réguas e matriz ainda sem classificação.

Somente oportunidades de Tecnologia podem ser vinculadas a uma proposta aprovada NextDrop do mesmo objetivo e com etapa e fonte primária compatíveis. O botão explícito solicita o parecer ao AI-02 já existente. O servidor revalida o vínculo antes e depois da inferência e o serviço A3 volta a conferir versão, aprovação e evidências antes de gravar o parecer. O AI-02 continua consultivo e restrito ao caso sintético NextDrop; não executa melhoria, não recebe detalhes de clientes e não foi generalizado para outros processos. Processos e Capacitação permanecem como propostas humanas. A exportação XLSX refaz o controle de escopo e evidências antes de abrir o plano e marca indisponibilidade de vínculos que perderam a versão. A planilha contém Plano de ação, Rastreabilidade e Contexto. O XLS legado do AI-02 preserva formato e rota.

A integração reutiliza no mesmo código as dependências técnicas das entregas A3/AI-02/XLS dos PRs #90–94. Isso não é merge em main, promoção do PR ou publicação. Novo piloto e homologação de cálculo ficam desativados por padrão. Sem credenciais no repositório, na documentação ou na planilha.

## Matriz dos 30 critérios da especificação

Legenda: **T** evidência técnica; **P** parcial, não aprovado no aceite; **A** aguarda execução no ambiente de homologação ou decisão metodológica. Toda linha requer validação final no recorte autorizado.

| ID | Critério | Evidência ou lacuna | Estado |
|---|---|---|---|
| CA01 | Quatro dimensões oficiais | Catálogo e motor testados na ordem D01–D04 | T |
| CA02 | Escala fixa 0–6 | Motor, SVG e contrato | T |
| CA03 | Cálculo sobre valores persistidos | PG com recarga, dados e fórmula versionada | T |
| CA04 | A/B independentes | Radar sem conversão. A03 permite leitura humana exploratória com fontes por eixo. Simulação isolada e NE fora das 30 posições | T |
| CA05 | Versão de metodologia | Persistida e verificada na leitura e comparações | T |
| CA06 | Média dos critérios válidos | Testes com 4/3/5 e 0/3/6 | T |
| CA07 | IMP com quatro pesos iguais | Motor, sem IMP definitivo parcial | T |
| CA08 | Zero, NE e NA distintos | Cálculo, cobertura, justificativa e aprovação de NA | T |
| CA09 | Cobertura aplicável | Testes com NE e NA; cobertura nula quando sem aplicáveis | T |
| CA10 | Sem resultado definitivo incompleto | Revisão rejeita falta de cobertura/justificativa; revogação retira o IMP | T |
| CA11 | Precisão interna | Não arredondar antes da exibição percentual/decimal | T |
| CA12 | Abrir após avaliação | Fluxo Assess → A03 → rascunho → radar; falta aceite contínuo com Auth0 real e aprovação em staging | P |
| CA13 | Coordenadas corretas | Escala fixa; teste zero no eixo e tabela de valores | T |
| CA14 | Estados vazio/parcial/pendente/validado/erro | Teste de vazio, parcial, perda de acesso e recuperação após indisponibilidade. Falta conferir os estados em homologação real | P |
| CA15 | Sem fechar contorno sem eixo | Sem preenchimento; segmentos só entre eixos válidos | T |
| CA16 | Detalhamento | Referência, nota e justificativa por critério | T |
| CA17 | Celular e desktop | Chromium em 390 e 1.365 px no piloto | T |
| CA18 | Acessibilidade | Nome acessível do radar, foco, teclado e movimento reduzido em esquemas claro e escuro. Falta validação assistiva manual e contraste visual | P |
| CA19 | Até três processos | Motor/SQL e overlay; gate de compatibilidade; falta aceite com dados reais | T |
| CA20 | Incompatibilidade sinalizada | Processo/escopo/versão/aplicabilidade e comunicado na interface | T |
| CA21 | Evolução do mesmo processo | Consulta de até 50 registros com estado atualizado de revisão e evidências, indicação de versão incompatível e comparação de duas janelas. Falta homologar uma série real comparável | P |
| CA22 | Metas por dimensão | Registros append-only; meta zero aceita | T |
| CA23 | Gap de maturidade | Meta − atual; nulo se sem nota; positivo e negativo testados | T |
| CA24 | Origem das evidências | Vínculo por critério e evidência normalizado com FK de caso; justificativa preservada; legado sem vínculo fica sem nota | T |
| CA25 | Plano rastreável | Avaliação/critério/evidência/dor/ação/benefício/frente com auditoria e XLSX | T |
| CA26 | Tecnologia → AI-02 | Fluxo técnico restrito ao NextDrop, com revisão e versão; falta homologar integração autorizada fora do caso de ensaio | P |
| CA27 | Resultados imutáveis | Tabelas append-only e sem rotas de edição; revisão não sobrescreve | T |
| CA28 | Isolamento por tenant | RLS PostgreSQL 16 com papéis de ensaio; ainda não confirmado com duas organizações Auth0 reais | A |
| CA29 | Auditoria de cálculo/validação/publicação | Eventos de proposta, cálculo, revisão, metas, plano, consenso e exportação de A03. Publicação pendente | P |
| CA30 | Idempotência e consistência | Replay, conflito e gravação auditada; falta aceite dos fluxos no ambiente real | P |

Em 15/12/2026, 22 critérios têm evidência técnica, sete permanecem parciais (CA12, CA14, CA18, CA21, CA26, CA29 e CA30) e CA28 requer o ensaio de isolamento no ambiente real. A soma não representa um percentual de homologação. Os ensaios de banco descartável e navegador não encerram sozinhos nenhum dos critérios pendentes.

## Sequência para homologação real após a conclusão do desenvolvimento

1. Usar preview HTTPS protegido de uma configuração de staging aprovada. Não aproveitar credenciais ou banco de produção. Confirmar callback/logout exatos no Auth0, duas identidades de teste autorizadas com organizações diferentes e nenhum papel de administração usado durante o teste.
2. Provisionar PostgreSQL isolado e funções distintas de migração e execução. A função web usa grants mínimos e não pode ser proprietária, superusuária ou `BYPASSRLS`. Aplicar F1, F3–F6, A3/Quality/Architecture e as cinco migrações PRISMA. Fixtures do repositório não são dados de homologação real.
3. Configurar credenciais pelo serviço de segredos do ambiente, não no chat. Confirmar `APP_BASE_URL`, origem do Assess, Auth0 e URL de runtime do banco. Ativar flags apenas no ambiente aprovado; a versão de revisão permanece vazia até aceite metodológico.
4. Testar login, cadastro/reabertura de avaliação, revisão independente, histórico e metas com cada organização. Trocar IDs e evidências entre as duas e confirmar bloqueio, revogar acesso/evidência e repetir. Guardar status, commit, IDs pseudonimizados e evidências de auditoria; não gravar tokens.
5. Validar as 30 linhas, publicação controlada e acessibilidade. Só depois preparar aceite final, apresentar preview operacional e pedir separadamente autorização de merge e produção.

O preview Vercel READY é prova de build, não de staging funcional. Até o portão acima estar cumprido a entrega permanece em rascunho.
