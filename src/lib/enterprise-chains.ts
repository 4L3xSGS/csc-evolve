/** Reference enterprise value-chain perspectives; not tenant-specific records. */
export const EVOLVE_CHAIN_KNOWLEDGE = {
  "version": "1.0.0",
  "chains": [
    {
      "id": "VALUE",
      "name": "Cadeia de Valor",
      "perspective": "Margem e vantagem competitiva",
      "groups": [
        {
          "name": "Logística de Entrada",
          "processes": [
            "Recebimento",
            "Armazenamento de matérias-primas",
            "Controle de estoque de matérias-primas",
            "Devolução a fornecedores"
          ]
        },
        {
          "name": "Operações e Produção",
          "processes": [
            "Transformação de insumos",
            "Usinagem",
            "Montagem",
            "Embalagem",
            "Manutenção de equipamentos"
          ]
        },
        {
          "name": "Logística de Saída",
          "processes": [
            "Armazenamento de produtos acabados",
            "Consolidação de pedidos",
            "Processamento de pedidos",
            "Distribuição física"
          ]
        },
        {
          "name": "Marketing e Vendas",
          "processes": [
            "Gestão de canais",
            "Precificação",
            "Publicidade",
            "Gestão da força de vendas",
            "Seleção de pontos de venda"
          ]
        },
        {
          "name": "Serviços e Pós-Venda",
          "processes": [
            "Instalação",
            "Suporte técnico",
            "Treinamento",
            "Fornecimento de peças",
            "Resolução de reclamações"
          ]
        },
        {
          "name": "Infraestrutura e Apoio",
          "processes": [
            "Gestão financeira",
            "Jurídico",
            "Contabilidade",
            "Recrutamento e retenção",
            "Pesquisa e desenvolvimento"
          ]
        }
      ]
    },
    {
      "id": "SUPPLY",
      "name": "Cadeia de Suprimentos",
      "perspective": "Fluxos de materiais, informações e capital",
      "groups": [
        {
          "name": "Procure-to-Pay (P2P)",
          "processes": [
            "Homologação de fornecedores",
            "Cotação",
            "Ordens de compra",
            "Recepção física e fiscal",
            "Contas a pagar"
          ]
        },
        {
          "name": "Planejamento de Produção",
          "processes": [
            "Planejamento de capacidade",
            "Sequenciamento de produção",
            "MRP"
          ]
        },
        {
          "name": "Order-to-Cash (O2C)",
          "processes": [
            "Entrada de pedidos",
            "Análise de crédito",
            "Faturamento",
            "Expedição",
            "Contas a receber"
          ]
        },
        {
          "name": "Logística Reversa",
          "processes": [
            "Devoluções por defeito",
            "Recolhimento de embalagens",
            "Descarte ecológico"
          ]
        }
      ]
    },
    {
      "id": "LOGISTICS",
      "name": "Cadeia Logística",
      "perspective": "Armazenamento e movimentação física",
      "groups": [
        {
          "name": "Gestão de Armazém (WMS)",
          "processes": [
            "Endereçamento",
            "Inventário cíclico",
            "Picking",
            "Packing"
          ]
        },
        {
          "name": "Gestão de Transportes (TMS)",
          "processes": [
            "Consolidação de carga",
            "Contratação de fretes",
            "Cubagem",
            "Auditoria de fretes"
          ]
        },
        {
          "name": "Roteirização e Entrega",
          "processes": [
            "Planejamento de rotas",
            "Rastreamento de frota",
            "Monitoramento de última milha"
          ]
        }
      ]
    },
    {
      "id": "DEMAND",
      "name": "Cadeia de Demanda",
      "perspective": "Sinais do mercado e consumidores",
      "groups": [
        {
          "name": "Inteligência de Mercado",
          "processes": [
            "Análise de tendências",
            "Shopper insights",
            "Monitoramento da concorrência"
          ]
        },
        {
          "name": "Gestão de Categorias",
          "processes": [
            "Definição de mix de produtos"
          ]
        },
        {
          "name": "Geração de Demanda",
          "processes": [
            "Campanhas de incentivo",
            "Trade marketing",
            "Fidelização"
          ]
        }
      ]
    },
    {
      "id": "SECTOR",
      "name": "Cadeia Produtiva e Setorial",
      "perspective": "Ecossistema externo e regulação",
      "groups": [
        {
          "name": "Extração e Produção Primária",
          "processes": [
            "Mineração",
            "Agricultura",
            "Pecuária",
            "Extração de petróleo"
          ]
        },
        {
          "name": "Transformação Industrial Intermediária",
          "processes": [
            "Conversão de matérias-primas em insumos"
          ]
        },
        {
          "name": "Regulação Setorial",
          "processes": [
            "Normas alfandegárias",
            "Tarifas de importação",
            "Cotas de mercado",
            "Auditorias regulatórias"
          ]
        }
      ]
    }
  ],
  "crossCutting": [
    {
      "id": "SOP",
      "name": "S&OP",
      "purpose": "Integra demanda, produção, suprimentos e finanças",
      "chainIds": [
        "DEMAND",
        "SUPPLY",
        "VALUE"
      ]
    },
    {
      "id": "MASTER_DATA",
      "name": "Governança de Dados Mestres",
      "purpose": "Sincroniza produtos, clientes, fornecedores e preços",
      "chainIds": [
        "VALUE",
        "SUPPLY",
        "LOGISTICS",
        "DEMAND",
        "SECTOR"
      ]
    },
    {
      "id": "SCRM",
      "name": "Gestão de Riscos da Cadeia de Suprimentos",
      "purpose": "Continuidade e contingências mult cadeia",
      "chainIds": [
        "SUPPLY",
        "LOGISTICS",
        "VALUE",
        "DEMAND",
        "SECTOR"
      ]
    }
  ],
  "notes": [
    "Cadeias são perspectivas complementares e podem compartilhar processos; não equivalem automaticamente a fluxos E2E.",
    "P2P significa Procure-to-Pay neste catálogo; Plan-to-Produce permanece um fluxo E2E distinto.",
    "O2C é subconjunto operacional possível de Lead-to-Cash, não sinônimo universal.",
    "Cadeia produtiva setorial pode ultrapassar os limites da organização."
  ]
} as const;
export type EvolveChainId = (typeof EVOLVE_CHAIN_KNOWLEDGE.chains)[number]["id"];
export const SMARTPHONE_SALE_SCENARIO = [
 {phase:"Antes do pedido",events:["DEMAND: Inteligência de Mercado / Análise de tendências","DEMAND: Gestão de Categorias / Definição de mix de produtos","VALUE: Marketing e Vendas / Precificação","SUPPLY: Planejamento de Produção / MRP","SOP: Conciliar previsão, capacidade e margem"]},
 {phase:"Pedido confirmado",events:["SUPPLY: Order-to-Cash / Entrada de pedidos","SUPPLY: Order-to-Cash / Análise de crédito","MASTER_DATA: Validar cliente, SKU e preço","LOGISTICS: Gestão de Armazém (WMS) / Picking"]},
 {phase:"Preparação e envio",events:["LOGISTICS: Gestão de Armazém (WMS) / Packing","LOGISTICS: Gestão de Transportes (TMS) / Consolidação de carga","LOGISTICS: Roteirização e Entrega / Monitoramento de última milha","SUPPLY: Order-to-Cash / Faturamento"]},
 {phase:"Após a entrega",events:["SUPPLY: Order-to-Cash / Contas a receber","VALUE: Serviços e Pós-Venda / Suporte técnico","SUPPLY: Logística Reversa / Devoluções por defeito (se aplicável)","SCRM: Monitorar interrupções logísticas e fornecimento"]}
] as const;
