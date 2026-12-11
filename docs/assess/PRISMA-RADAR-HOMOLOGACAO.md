# PRISMA Maturity Radar: entrega técnica em branch

## O que mudou

A área de trabalho do EVOLVE ganha um painel autenticado de ensaio, desabilitado por padrão. Nele é possível registrar um rascunho com a rubrica v0.3, ver quatro dimensões de 0 a 6, checar critério e evidência, reabrir o histórico por processo e registrar versões de metas sem sobrescrever a avaliação. O identificador de processo representa provisoriamente o caso Assess autorizado no F1, não o catálogo demonstrativo de Operações. O piloto antigo (#95) não foi reescrito ou adotado como fonte de dados.

O cálculo versão `1.0-draft` usa a média simples da especificação candidata. A regra do menor critério do piloto #95 ficou intacta. As 84 âncoras de Processos foram transcritas da seção A03 do [Manual Mestre](https://docs.google.com/document/d/1x019AsvUf7w49HdZAbRgPK0GIIh9vdl_zjRhsMN0Eaw/edit): D1–D4 correspondem a D01–D04. Zero exige evidência ativa, NE não é zero, NA só deixa o denominador com revisão. O índice definitivo depende de cobertura integral nas quatro dimensões e registro independente de revisão. Os eixos A/B não são derivados do radar.

## Uso e segurança

- Entrada: Área de trabalho → Abrir Radar PRISMA (piloto). O acesso exige Auth0 e F1 no servidor. Consultar histórico requer objetivo e caso Assess do ambiente autorizado.
- As APIs respeitam as permissões atuais do objetivo e a sessão. A identidade não vem do corpo do pedido. A política SQL força isolamento por tenant e objetivo, com runtime não proprietário e sem privilégios de bypass. A evidência é reconferida na leitura; revogação retira a contribuição do critério e bloqueia o IMP e a comparação do resultado que perdeu cobertura.
- Cada recorte/período registra um novo resultado. Criar, versionar meta e revisar usam chaves idempotentes; gravam auditoria na mesma transação. Não há rota para editar resultado gravado. Se houver correção, registrar nova avaliação. O seletor de histórico retorna até 50 avaliações recentes.
- Comparações permitem de dois a três processos do mesmo objetivo, com avaliações homologadas e compatibilidade estrita de recorte, período, versões e conjunto de critérios aplicáveis. A falta de equivalência bloqueia a comparação; não se atribui zero a dimensão sem nota. Comparação entre objetivos requer desenho e validação de autorização adicionais.
- Aplicação de ensaio somente em PostgreSQL descartável: F1 → F3–F6 → migrações PRISMA de avaliação, metas e revisão; os grants de exemplo ficam nos fixtures. A flag de piloto é `EVOLVE_PRISMA_RADAR_PILOT_ENABLED`. A versão `EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION` deve permanecer **não definida** até aceite metodológico registrado. A homologação simulada nos testes não é aprovação da fórmula nem autenticação em staging.
- Integração AI-02 e Excel: não ativa nesta entrega. Os PRs #93/#94 ainda são pilotos separados do caso NextDrop. O vínculo futuro precisa verificar o mesmo tenant/objetivo, a avaliação homologada, o critério e as evidências ativas, e a proposta AI-02 vigente e revisada. O arquivo deverá manter a origem de cada ação, dor, benefício esperado e frente. Não classificar toda lacuna como automação, não disparar ação e não substituir a exportação XLS do AI-02.

## Evidência prevista para aceite

`npm run test:methods` cobre CT01–CT11, fronteiras de entrada e rubrica; o teste PostgreSQL descartável cobre isolamento, idempotência, histórico, metas, revisão independente, comparação e retirada de evidência. Playwright testa o fluxo de rascunho até painel e recarga em 390 e 1.365 px com sessão simulada. Faltam calibração com avaliadores, integração AI-02/Excel e homologação com Auth0 real em duas organizações conforme M01. Sem merge na main ou publicação.

**Atualização da integração:** a matriz de evidências, os estados atuais, a distinção metodológica e o roteiro de homologação estão em [PRISMA-RADAR-RASTREABILIDADE.md](PRISMA-RADAR-RASTREABILIDADE.md). A referência “não ativa nesta entrega” descreve o checkpoint original do PR #96, antes do vínculo desenvolvido na continuação da branch.
