# EVOLVE e PRISMA | Entregas e revisão

**Candidato em integração, PR #97, 15/12/2026.** O objetivo é validar o funcionamento em um ambiente descartável. Todas as funcionalidades novas vêm desligadas. Os resultados de ensaio não autorizam publicação nem ativação de provedores.

## Como funciona a área de trabalho

A página `/workspace/entregas` é aberta pela área autenticada. O servidor obtém organização e ator da sessão e da autorização F1. A consulta de produtos, calibração, entregas, benefícios e pareceres exige permissão para o objetivo e usa o identificador do caso de Assess. A biblioteca tem permissão adicional por organização. A API `POST /api/evolve/deliveries` exige JSON, origem HTTPS exata e o cabeçalho `X-Evolve-Workspace` igual a `1`. Não aceita identidade, permissões ou notas de maturidade fornecidas no corpo. Uma resposta 401 ou 403 descarta o contexto exibido.

### Oito produtos de Assess

O responsável registra os campos e seleciona fontes ativas do caso. O servidor monta uma versão imutável e o histórico exibe até 15 versões recentes do produto. Outra pessoa autorizada examina o conteúdo e as fontes, decide aprovar, devolver ou rejeitar e registra o motivo. Uma alteração exige nova versão e revisão. A consulta confere as evidências novamente. Só a versão atual aprovada pode ser baixada. O Excel completo exige os oito produtos válidos simultaneamente.

| Produto | Entrada e evidência de saída |
|---|---|
| A01 · Diagnóstico | Síntese, escopo, achados, impacto e limites do recorte |
| A02 · Arquitetura e AS-IS | Processo, atores, interfaces, eventos e exceções. Registro estruturado, sem alegação de modelo BPMN validado |
| A03 · Maturidade | Registro PRISMA do mesmo caso, interpretação e limitações. A versão conserva período, rubrica, justificativas, fontes, pesos, cobertura e metas. Sem aprovação final para radar preliminar. Uma revisão ou mudança de meta exige gerar a nova versão |
| A04 · Riscos e controles | Exposição, causa, controle, lacuna, proprietário e plano |
| A05 · Oportunidades | Problema, intervenção, valor, esforço, risco, prioridade e dependências. A versão e a linha identificam a origem de uma entrega |
| A06 · Roadmap | Onda, dias de início e fim entre 1 e 90, responsável, entrega, aceite e hipótese |
| A07 · Business case preliminar | Cenário, custos, benefícios potenciais, premissas, sensibilidade e ressalvas. Saldo potencial em reais calculado em centavos. Sem reconhecimento financeiro automático |
| A08 · Evidências | Fonte, qualidade, responsável, medição, lacunas e decisão de aceite |

### Calibração PRISMA

Na aba **Calibração**, selecionar duas avaliações de autores diferentes do mesmo caso, recorte, período, modelo e versão de cálculo. Conferir os doze critérios, notas zero, NE, NA, desvios e diferenças de fonte. Registrar tipo de processo, universo e amostra, decisão por divergência, fundamento e proposta de ajuste ou manutenção da âncora. A comparação não escolhe uma nota pelo grupo. Preservar as evidências das sessões independentes.

O próximo par precisa ser produzido depois do consenso anterior para o mesmo recorte e amostra. O histórico apresenta as últimas vinte rodadas. O servidor verifica novamente as fontes. Registro de rodada, repetição e validação metodológica são decisões distintas. Os ensaios sintéticos manual e automatizado servem para testar a implementação. Falta executar os dois pilotos com avaliações de pessoas independentes e obter aceite explícito de evidência mínima, aplicabilidade, cobertura, pesos, consolidação e posição A/B. A classificação A/B continua em aberto.

### Execute, Monitor e benefícios

1. Após aprovação do caso e de A05, escolher a linha da oportunidade, a iniciativa cadastrada no ciclo e o indicador do caso com linha de base. Informar desenho futuro, risco, mudança, responsável, teste, critério de sucesso, fórmula, janela e qualidade. Selecionar o comprovante ativo da entrega.
2. Um revisor diferente do autor da entrega confere os dados. A aceitação conclui a iniciativa e fixa o vínculo ao indicador. A decisão e o vínculo são atômicos. Registros legados permanecem sem associação presumida.
3. Na aba **Benefícios**, selecionar um cenário aprovado de A07 e a observação de uma iniciativa aceita. Registrar o identificador contábil e o valor realizado. O sistema mantém a previsão original e o valor informado em centavos. A validação exige outra pessoa com atribuição financeira explícita no objetivo.
4. Nesta implementação piloto, cada lançamento e cada observação podem fundamentar um único valor por organização. A chave de lançamento é normalizada para maiúsculas. O sistema não soma estimativa e realizado. A Controladoria ainda precisa conferir período, atribuição causal, equivalência de lançamentos com códigos diferentes e política para rateios ou estornos.

### Optimize

| Papel | Comportamento implementado | Limite |
|---|---|---|
| AI-05 · Performance Analyst | Apura distância à meta, polaridade, variação e ocorrências fora da meta | Até 24 medições recentes do mesmo indicador. Uma medição não demonstra tendência |
| AI-06 · Benchmark Researcher | Localiza o melhor registro anterior da série autorizada. Permite conferir um trecho literal TXT com versão, linha e SHA-256 | Busca individual e privada. Sem envio do trecho ao modelo ou anexação automática ao parecer |
| AI-07 · Benchmark Analysts | Calcula a distância ao registro histórico de referência | Requer histórico e revisão de comparabilidade. Sem ranking externo |
| AI-08 · Opportunity & Simulation | Compara um valor hipotético e a meta, com premissa do analista | Só executa quando há cenário. Sem previsão causal |
| AI-09 · Improvement Strategist | Seleciona encaminhamento permitido conforme meta, histórico e cenário | Regras locais por padrão. Modelo opcional limitado a estados e opções predefinidas, testado com respostas controladas |

A análise é consultiva. Enviar uma proposta exige histórico vigente e vínculo aceito entre iniciativa e indicador. O revisor pode reabrir o parecer pelo identificador da proposta. A política de dados verifica as fontes históricas e da entrega em cada consulta, aprovação e retorno ao Assess. A aprovação da proposta gerada a partir do relatório exige outro ator. O retorno ao ciclo é explícito. As rotas anteriores de proposta manual permanecem separadas. O piloto não demonstra cinco modelos de IA independentes em operação, pesquisa externa, RAG semântico nem inferência em serviço real.

### Biblioteca privada

Pesquisar por título, descrição ou categoria. A filtragem por organização e classificação acontece antes da paginação. O usuário precisa de uma permissão própria. O acesso ao material confidencial requer propriedade ou atribuição explícita. Apenas o proprietário com escrita pode enviar uma nova versão. Arquivos TXT em UTF-8 e PDF têm limite de 2 MiB. A análise de PDF exige resposta limpa de clamd em loopback. Falha ou indisponibilidade bloqueia o envio. O teste automatizado cobre a recusa simulada. Falta homologar o verificador em execução e a política de retenção e recuperação.

O armazenamento do piloto usa conteúdo binário privado na mesma transação PostgreSQL que registra metadados, versão e auditoria. O download é um anexo sem cache e confere o tamanho e o SHA-256 da versão escolhida. A consulta de trecho também gera auditoria. Não há URL pública do objeto. A identidade da organização e a chave interna de armazenamento são resolvidas pelo servidor.

## Ensaio reproduzível e reversão

O [workflow PostgreSQL](../../.github/workflows/prisma-postgres.yml) prepara o banco descartável com F1, F3–F6, PRISMA, A3, origem de medições, biblioteca e [migração de entregas](../architecture/evolve-deliveries-migration.sql). As permissões de teste estão em [fixtures específicas](../../tests/sql/deliveries-fixtures.sql). Elas não devem ser aplicadas a ambientes reais. O runtime deve ter privilégios mínimos, sem propriedade, sem administração e sem contorno de RLS. Só o administrador gerencia autorizações da biblioteca e da validação financeira.

| Controle | Escopo |
|---|---|
| `EVOLVE_DELIVERY_ENABLED` | Área e API de entregas |
| `EVOLVE_PRIVATE_LIBRARY_ENABLED` | Biblioteca e consulta de referências |
| `EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED` | Aceite, benefícios e análise de indicadores |
| `EVOLVE_PRISMA_RADAR_PILOT_ENABLED` | PRISMA e calibração |
| `EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION` | Permanece vazio até decisão formal sobre a versão |
| `EVOLVE_OPTIMIZE_LOCAL_ENABLED` | Classificação opcional em loopback, com `EVOLVE_OPTIMIZE_LOCAL_PORT` e `EVOLVE_OPTIMIZE_LOCAL_MODEL` |

Os [testes de integração](../../tests/integration/deliveries.pg.test.mjs) exercitam versões, aprovação independente, leitura do Excel, revogação, concorrência, histórico, integridade, isolamento, rollback de transações, controle financeiro e pareceres. Os [testes de navegador](../../tests/browser/prisma-deliveries.spec.mjs) usam Chromium, servidor Next.js local, sessão simulada e PostgreSQL descartável. O ensaio de CI não altera credenciais nem provedores externos.

Para interromper o piloto, desligar a área e os módulos, preservar dados e logs, retornar à aplicação anterior compatível e conferir permissões e trilhas antes de qualquer reabertura. Não remover tabelas ou políticas para contornar falhas. Seguir o [plano de recuperação e liberação](EVOLVE-CONSOLIDACAO-2026-12-10.md) com cópia e restauração ensaiadas antes de qualquer promoção.

A decisão de ativação externa continua posterior à conclusão funcional e ao aceite metodológico. A [matriz do PRISMA](../assess/PRISMA-RADAR-RASTREABILIDADE.md) acompanha os critérios abertos.
