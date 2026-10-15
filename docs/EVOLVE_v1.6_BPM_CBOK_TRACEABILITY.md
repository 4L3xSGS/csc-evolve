# EVOLVE v1.6 — rastreabilidade metodológica e governança

## Diretriz de produto
O EVOLVE segue a metodologia **original** Assess → Execute → Monitor → Optimize, orientada pelos princípios Evaluate, Value, Orchestrate, Learn, Validate e Expand. O BPM CBOK 4.0 é uma **referência conceitual de BPM**, e não um modelo de maturidade ou certificação oficial da ABPMP. Este documento não substitui o conteúdo do livro.

## Mapeamento do esquema de dados
| Etapa EVOLVE | Entidades v1.6 | Propósito de gestão de processos |
| --- | --- | --- |
| Base transversal | organizations, memberships, units, processes | Governança, donos, inventário, estrutura e accountability |
| Assess | assessments, gaps, documents, indicators | Diagnóstico, evidências, indicadores de baseline e lacunas |
| Execute | initiatives, gaps, processes | Transformar oportunidades aprovadas em iniciativas rastreáveis |
| Monitor | indicators, measurements, initiatives | Medir desempenho, acompanhar metas e benefícios |
| Optimize | measurements, assessments, initiatives, documents | Fundamentar novos ciclos de melhoria e priorização |
| Governança | audit_events, memberships | Rastreabilidade, responsabilidade e autorização futura |

## Critérios não negociáveis
1. Nenhuma recomendação de IA substitui aprovação humana.
2. Maturidade EVOLVE tem critérios próprios, explícitos e versionados.
3. O processo é o objeto central; evidências, indicadores, gaps e iniciativas devem ser vinculados a ele.
4. Baseline, meta, realizado e benefício validado são conceitos distintos.
5. Rastreabilidade de decisões, fontes e responsabilidades desde Assess até Optimize.
6. Segurança por organização e classificação documental antes de uso corporativo.

## Estado e limitações
A v1.6 entrega apenas **schema e testes**. Não há autenticação, RBAC efetivo, API, workflow de aprovação, modelagem BPMN, cadastro completo de processos, interface integrada, benchmark comprovado nem implantação. A tabela memberships guarda papéis, mas não impõe autorização por operação. Os testes PostgreSQL cobrem isolamento inicial, não garantem resistência a SQL injection ou vazamento por aplicação.

## Critérios para próxima entrega
- Identidade autenticada e autorização por operação, processo e documento.
- Persistência de onboarding e inventário com API segura.
- Testes de isolamento e autorização negativos, inclusive cenários com SQL injection.
- Evolução de Assess com critérios de maturidade EVOLVE formalizados.
