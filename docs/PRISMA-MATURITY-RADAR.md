# PRISMA Maturity Radar — especificação v1.0
Status: proposta aprovada para início de desenvolvimento; calibração metodológica pendente. Sem merge ou publicação autorizados.
## Escopo
Assess: radar de quatro dimensões do pilar Processos: D01 Direção e resultados; D02 Governança e responsabilidades; D03 Arquitetura e padrões do fluxo; D04 Melhoria e adaptação. Confirmar IDs e catálogo oficial antes da integração. Escala fixa 0–6; eixos A0–A5 e B0–B4 independentes, sem conversão automática.
## Cálculo
Critérios inteiros 0–6 sustentados por evidências. Zero é ausência comprovada; NE, pendente e contraditório são nulos; NA somente mediante aprovação. Média simples dos critérios válidos; cobertura = válidos / aplicáveis. Sem aplicáveis, resultado nulo. IMP = média das quatro dimensões (25% cada), publicado apenas com cobertura integral e homologação. Percentual = IMP/6*100. Sem arredondamento intermediário; radar 1 decimal, detalhe 2. Metas por dimensão, gap = meta - atual. Pesos e NA sujeitos à calibração.
## UX
Radar após avaliação, indicadores, cobertura, detalhe de critérios/evidências, estados não iniciado, parcial, sem evidências, aguardando validação, homologado, erro e zero comprovado. Nulos não são zeros; polígono aberto sem preenchimento quando faltam dimensões. Comparar até três processos homologados com versões, escopos e aplicabilidade compatíveis; bloquear incompatíveis. Histórico imutável, AS-IS/TO-BE. Atual #159AAB, comparação #8B80DD, meta #D6A347; traçados distintos, acessibilidade textual, teclado, claro/escuro e mobile.
## Dados e integração
Reutilizar catálogo versionado, assessment, criterion results, evidence links, dimension/pillar/axis results, targets, improvement links e audit events. Contrato: tenantId, processId, assessmentId, modelVersion, calculationVersion, status, scale, dimensions[{id,name,score,coverage,target,gap,status}], summary{maturityIndex,normalizedIndex,coverage}, axisA, axisB. API autenticada, RLS, auditoria e idempotência. IA interpreta evidências; motor determinístico calcula. Vincular lacunas às ações, dores, benefícios e frentes processos/tecnologia/capacitação; AI-02 somente oportunidades pertinentes; exportação XLSX.
## Aceite
CA01–05: quatro dimensões, escala fixa, critérios persistidos, independência A/B, versão.
CA06–11: médias, pesos, zero versus nulo, cobertura, bloqueio de publicação parcial, precisão.
CA12–18: radar após conclusão, coordenadas corretas, estados, polígonos abertos, detalhe, responsividade, acessibilidade.
CA19–23: até três processos, compatibilidade, histórico, metas, gaps.
CA24–30: evidências, melhorias, AI-02, imutabilidade, isolamento tenant, auditoria, idempotência.
Testes mínimos: [4,3,5] => 4; [0,3,6] => 3; [4,NE,6] => 5 preliminar e 2/3 cobertura; todos NE => null; todos zero => 0; [4,NA aprovado,6] => 5 e cobertura integral; quatro dimensões 6 => IMP 6; dimensão ausente => IMP null; meta 5 atual 2.6 => gap 2.4; meta 4 atual 5 => -1; incompatibilidade bloqueada; acesso cross-tenant negado; operação repetida idempotente; histórico preservado.
## Etapas
1. Fundação determinística e testes. 2. Integração catálogo/persistência/API. 3. Dashboard individual. 4. Comparações e metas. 5. Melhorias. 6. Homologação e autorização de release.
