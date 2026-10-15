# EVOLVE — Protótipos HTML

Histórico preservado dos protótipos independentes (HTML, CSS e JavaScript, sem build). O projeto Next.js continua em `src/`.

| Versão | Arquivo | Evolução |
| --- | --- | --- |
| Inicial | `evolve_preview.html` | Dashboard e gestão demonstrativa |
| 0.7 | `EVOLVE_BPM_CBOK_v0.7.html` | Inteligência BPM e governança |
| 0.8 | `EVOLVE_Studio_v0.8.html` | Assess Studio com evidências |
| 0.9 | `EVOLVE_Design_System_v0.9.html` | Design System e padrões visuais |
| 1.0 | `EVOLVE_Transformation_Suite_v1.0.html` | Landing de suíte de transformação |
| 1.1 | `EVOLVE_Transformation_Workspace_v1.1.html` | Encaminhamento Assess → Execute |

## Como testar v1.1

Baixe `EVOLVE_Transformation_Workspace_v1.1.html` e abra no navegador. Entre em **Assess Studio**, selecione um processo e marque uma dimensão como **Parcial** ou **Não evidenciado**. Clique em **Enviar lacunas ao Execute →**. No **Transformation Workspace**, preencha responsável, prazo, KPI, meta e benefícios; depois crie uma iniciativa vinculada ao processo. Consulte a iniciativa no módulo **Iniciativas**.

A conversão é manual e evita duplicatas por processo, dimensão e data da avaliação. A gestão de iniciativas continua independente da conclusão do plano, e os valores financeiros são declaratórios. Persistência via `localStorage` (origem do navegador); sem servidor, autenticação ou colaboração. Faça backups regulares. Não use dados confidenciais.

## Fundamentação metodológica

A concepção foi informada pelo *BPM CBOK 4.0* da ABPMP (estratégia, análise, desenho, medição, transformação, governança e repositório), sem reproduzir o texto do livro. A pontuação e a jornada EVOLVE são metodologias próprias; não representam certificação ou endosso da ABPMP.

## Próximas prioridades

1. Testes de interface, responsividade, acessibilidade e integridade dos dados em navegadores reais.
2. Migração dos protótipos para componentes reutilizáveis Next.js e integração com a base de código principal.
3. Modelo persistente e autenticado com auditoria, permissões e rastreabilidade entre processos, avaliações, iniciativas, KPIs e benefícios.
