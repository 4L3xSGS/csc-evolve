# EVOLVE — Plano de implementação integral F3–F6

Status: especificação de execução; NÃO é homologação ou conclusão funcional.

## Premissas e dependências
- F1 (identidade Auth0, PostgreSQL, RLS, autorização por tenant/objetivo/evidência, auditoria, migrações e segurança) é gate obrigatório para persistência real.
- Nenhuma ação de agente modifica produção sem autorização humana, contexto de tenant, escopo, auditoria e idempotência.
- A seleção de métodos é parcimoniosa: usar apenas o que objetivo, maturidade, evidências e restrições justificarem; permitir nenhuma metodologia formal.
- Reaproveitar contratos existentes, não construir uma segunda plataforma paralela.
- Sem serviços pagos, merge, deploy ou alteração de flags sem aprovação explícita.

## Modelo transversal de dados
Entidades: tenant, usuário/membro, objetivo, caso, evidência (referência, classificação e proveniência), diagnóstico versionado, hipótese/causa, recomendação e alternativas, decisão humana, plano, ação, dependência, responsável, baseline, KPI, medição, alerta, experimento, oportunidade, ciclo de melhoria, evento de auditoria.
Cada entidade operacional exige tenant_id, objective_id, versão, timestamps, autor e rastreabilidade. Aplicar RLS e checagem de autorização por objetivo e evidência. Persistir eventos de transição e idempotency_key para operações de escrita.

## F3 — ASSESS
1. Captura validada do objetivo, contexto, restrições, maturidade e inventário de evidências.
2. Diagnóstico AS-IS, problemas, hipóteses causais e lacunas de evidência, com proveniência.
3. Motor de recomendação: seleção mínima de técnicas, justificativa, alternativas descartadas, confiança e pedido de informação quando insuficiente.
4. Revisão humana real: aprovar, rejeitar, solicitar complementação; comentário obrigatório, versão, autorização granular, trilha auditável e concorrência.
5. Entregáveis versionados: diagnóstico, mapa de dores, causas, priorização e roadmap inicial.
6. Caso NextDrop validado contra SLA, volumes e limitações conhecidos, sem inventar resultados.
Aceite: fluxos negativos e positivos com tenant isolado, evidência autorizada, decisão auditada e persistida; UI não pode confundir demonstração com produção.

## F4 — EXECUTE
1. Transformar recomendações aprovadas em plano com ações, responsáveis, datas, dependências e critérios de sucesso.
2. Máquina de estados draft -> awaiting_approval -> approved -> in_progress -> blocked/completed/cancelled, com transições autorizadas.
3. Atualizações idempotentes, comentários, anexos referenciados, histórico e bloqueios de dependência.
4. Gestão de riscos e impedimentos, revisão de mudanças de escopo e notificações não invasivas.
Aceite: nenhuma ação inicia sem aprovação, responsável e autorização; trilha e versões completas; execução de plano NextDrop rastreável até diagnóstico.

## F5 — MONITOR
1. Definir KPIs, unidade, fonte, baseline, meta, janela de apuração, proprietário e frequência.
2. Ingestão validada de medições com origem, deduplicação, qualidade e trilha temporal.
3. Painel de tendência, desvios e alertas configuráveis, evitando alarmes sem qualidade de dados.
4. Conectar indicadores a ações, objetivos e evidências; métricas não podem ser inventadas pela IA.
Aceite: cálculos determinísticos, valores ausentes tratados explicitamente, segregação por tenant e alertas reproduzíveis em testes.

## F6 — OPTIMIZE
1. Comparar baseline, meta, observado e efeito das ações, considerando limitações e fatores externos.
2. Gerar oportunidades priorizadas por impacto, esforço, risco, confiança e evidências.
3. Recomendação de experimentar, ajustar, encerrar ou iniciar novo ASSESS; decisão humana obrigatória.
4. Registrar aprendizado, hipótese, experimento, resultado e ciclo sucessor sem apagar histórico.
Aceite: ciclo fechado ASSESS -> EXECUTE -> MONITOR -> OPTIMIZE -> ASSESS; decisões rastreáveis e nenhuma otimização autônoma sem aprovação.

## Sequência de implementação
M1: contratos compartilhados e migrations PostgreSQL RLS.
M2: F3 persistente + UI e testes de autorização.
M3: F4 plano e execução supervisionada.
M4: F5 métricas, painéis e alertas.
M5: F6 experimentos, aprendizado e reinício de ciclo.
M6: testes de integração de 4 fases, performance, segurança, acessibilidade, desktop/mobile e homologação NextDrop.
M7: revisão humana de aceite e implantação separadamente autorizada.

## Gates por marco
- Código, typecheck, lint, testes unitários, integração PG16 e navegador.
- Migrações testadas em banco descartável; sem alteração de dados reais.
- Matriz de rastreabilidade requisito -> código -> teste -> evidência -> decisão.
- Nenhum marco declarado completo apenas porque CI ficou verde.
