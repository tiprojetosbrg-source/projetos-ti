# Prioridades dos Projetos BRG — Painel Executivo & Controle de Portfólio

Aplicação web em **JavaScript (Vanilla JS)** integrada ao **Firebase (Authentication + Cloud Firestore)** e **SheetJS (Excel `.xlsx`)** para gestão executiva de portfólio de projetos, acompanhamento de etapas sequenciais, pendências com checklist, roadmap temporal e geração de apresentações executivas em PDF.

---

## Principais Funcionalidades

### 1. Autenticação e Sincronização em Nuvem (Firebase)
- **Login corporativo** com e-mail e senha via Firebase Authentication.
- **Sincronização em tempo real (`onSnapshot`)** entre múltiplos usuários conectados simultaneamente.
- **Cache offline com sincronização entre abas** habilitado no Firestore.
- **Geração atômica de IDs sequenciais** (`counters/atividades`) no momento do envio de novos registros, evitando colisões e lacunas.
- **Auditoria automática** de data de atualização (`_updatedAt`) e usuário responsável (`atualizadoPor`).
- **Gravações otimizadas em lote (`writeBatch`)** para importações, atualizações em massa e recálculo seletivo de configurações.

---

### 2. Painel Executivo (Visão de KPIs e Gargalos)
- **4 Cards de KPIs globais em tempo real**:
  - Total de Atividades e Taxa de Conclusão (%);
  - Prioridades Críticas **P0 / P1 Ativas** (clicável para filtrar diretamente na tabela);
  - Atividades **Em Curso / Bloqueadas**;
  - Etapas **Fora do Prazo** (clicável para abrir o Relatório Executivo de Atrasos).
- **Radar de Demandas Críticas (P0 e P1)**:
  - Reordenação personalizada via **Drag & Drop** ou setas (ordem salva por usuário no navegador).
- **Pipeline Interativo por Status**:
  - Contadores dinâmicos por status configurado, listagem rápida de atividades e atalho para filtrar na tabela.
- **Pipeline do Ciclo da Demanda (Funil de Etapas)**:
  - Distribuição física dos projetos pelas etapas cadastradas com respectivos pesos percentuais.
- **Progresso por Projetos / Frentes**:
  - Taxa de conclusão e média de progresso por frente de trabalho.

---

### 3. Detalhe das Atividades (Tabela Avançada)
- **Visualização hierárquica (Projetos e Pendências)**:
  - Expansão sanfonada de etapas diretamente nas linhas da tabela.
  - Redimensionamento livre de colunas com persistência de larguras no navegador.
  - Cabeçalho fixo (`thead`) e rolagem encadeada que oculta o header e os cards KPI ao descer, maximizando o espaço útil da tabela entre a barra de ações e o rodapé.
- **Busca e Filtros Combinados**:
  - Pesquisa instantânea (com *debounce*) por ID, título, responsável, desenvolvedor e demais campos.
  - Modal de filtros combinados por **Tipo (Projeto / Pendência)**, **Cadeia de Valor (Pai)**, **Projetos**, **Área**, **Equipe**, **Prioridade (incluindo P0/P1)**, **Status (multisseleção)**, **Período (data início e fim)** e **Fora do Prazo**.
  - **Chips de filtros ativos** com remoção individual ou limpeza completa em um clique.
- **Paginação configurável**: 10, 25, 50, 100 itens por página ou exibição completa.

---

### 4. Gestão de Projetos, Etapas e Pendências
- **Cadastro e Edição com Rascunho Automático**:
  - Salvamento automático de rascunho em `sessionStorage` para evitar perda de dados em caso de atualização acidental da página.
  - Seletor personalizado de **Mês/Ano** respeitando os anos configurados no sistema.
- **Projetos com Trilha de Etapas Sequenciais**:
  - Múltiplas etapas com **Macro Etapa**, **Subetapa**, **Título**, **Prioridade**, **Responsável**, **Data Início**, **Data Programada**, **Data de Entrega**, **Observações** e **Dependências** (entre etapas da mesma atividade ou de outras atividades).
  - Reordenação de etapas e cálculo proporcional automático do progresso (%).
  - Regras inteligentes de obrigatoriedade de datas (ex.: flexibilização para itens em *Backlog*).
- **Pendências com Lista de Verificação (Checklist)**:
  - Adição de múltiplos itens de checklist antes das observações, com edição inline, exclusão e marcação individual de conclusão.
  - Cálculo automático e proporcional do progresso (%) da pendência e sincronização com o status (**Em Andamento** / **Concluído**).
  - Marcação interativa ao vivo diretamente pela **Modal de Detalhes**, com salvamento imediato no Firebase.
- **Modal de Detalhes e Edição Rápida de Etapa**:
  - Visualização consolidada de metadados, equipe técnica (Líder Tech Protheus, Líder Tech Webtrade, Desenvolvedor), observações, checklist e etapas filtráveis por busca, prioridade ou fase.
  - Edição individual rápida de qualquer etapa sem precisar abrir o formulário completo.

---

### 5. Atualização em Massa (De × Para)
- **Seleção granular em árvore (Atividade → Etapas)**:
  - Permite selecionar atividades inteiras ou marcar/desmarcar **etapas específicas** de cada atividade (com estado indeterminado na atividade pai e busca por atividade ou etapa).
  - Atalhos rápidos: *Expandir/Recolher etapas*, *Filtradas da tabela*, *Todas* e *Limpar*.
- **Construtor de múltiplas regras De × Para**:
  - Regras em nível de **Atividade** (Cadeia de Valor, Projetos, Área, Equipe, Status, Prioridade, Responsáveis, Datas) ou **Etapa** (Situação, Macro Etapa, Subetapa, Prioridade, Responsável, Datas).
- **Simulação prévia obrigatória** antes de confirmar e persistência em lote único (`writeBatch`) no Firestore.

---

### 6. Roadmap Estratégico (Timeline / Gantt)
- **Agrupamento flexível**: por **Frente/Projeto**, por **Equipe** ou **Lista Direta**.
- **Horizonte temporal dinâmico**: seleção múltipla de anos configurados com exibição de trimestres, meses e linha destacada do mês atual (com centralização automática em "Hoje").
- **Filtros dedicados**: Cadeia de Valor (Pai), Frentes, Prioridades (multisseleção) e Status.
- **Expansão de etapas na timeline**, barras com indicação visual de *carry-over* (continuidade fora do horizonte visível) e redimensionamento da coluna lateral com sincronização de rolagem horizontal.

---

### 7. Relatório Executivo de Etapas Fora do Prazo
- Identifica automaticamente **etapas vencidas** (calculando dias de atraso) e **etapas sem data programada**, desconsiderando atividades concluídas, bloqueadas, canceladas ou em backlog e etapas sob impedimento documentado.
- Exibe média de atraso, cards detalhados com link direto para a atividade, filtro rápido na tabela e **exportação dedicada para Excel (`.xlsx`)**.

---

### 8. Visão Executiva de Portfólio e Exportação em PDF
- **Seleção personalizada de escopo**: filtro por Cadeias de Valor (Pai), Projetos/Frentes, Status e intervalo de datas.
- **Modelos executivos interativos**:
  - **Status Report (RAG & SPI)**: cálculo automático de indicadores de prazo (PV, EV e **SPI — Índice de Desempenho de Prazo**), resumo executivo (*Overview*), entregas consolidadas, próximos passos e gestão de **Riscos / Pontos de Atenção** (automáticos por atraso e manuais editáveis).
  - **Cronograma Gantt (Consolidado e Detalhado por Etapas)** com seleção granular de atividades visíveis.
  - **Modo Slides** com navegação sequencial.
- **Exportação para PDF**:
  - Prévia de apresentação em modo paisagem, impressão nativa otimizada e download direto via `html2pdf.js`.

---

### 9. Importação e Exportação Excel (`.xlsx`)
- **Exportação Filtrada da Tabela ("Exportar Excel")**:
  - Respeita todos os filtros ativos e permite escolher exatamente quais colunas da **Atividade** (ID, Tipo, Título, Cadeia de Valor, Projetos, Área, Equipe, Etapa Atual, Responsáveis, Prioridade, Status, Progresso, Datas, Observações) e das **Etapas** (Ordem, Etapa Macro, Subetapa, Título, Prioridade, Responsável, Datas, Situação, Observações) entram no relatório.
- **Backup Completo em 3 Abas ("Baixar .xlsx Completo")**:
  - Gera planilha estruturada com `tb_Atividades`, `tb_Detalhes_ID` (incluindo `Trilha_Etapas_Ciclo` e `Checklist_Pendencia`) e `tb_Configuracoes` (incluindo Status, Prioridades, Etapas, Subetapas, Cadeias de Valor, Projetos, Áreas, Equipes e Anos do Roadmap).
- **Importação de `.xlsx` para o Firebase**:
  - Leitura via File System Access API (com fallback para `<input type="file">`), normalização automática de datas/acentos legados e carga em lote no Firestore.

---

### 10. Configurações Globais Dinâmicas
- Personalização em tempo real de **Nome da Organização**, **Ciclo Ativo**, **Status** (com renomeação e ordenação), **Prioridades**, **Etapas e Pesos (%)** (com distribuição automática e recálculo seletivo de atividades), **Subetapas**, **Cadeias de Valor (Pai)**, **Projetos**, **Áreas**, **Equipes** e **Anos do Roadmap**.

---

## Arquitetura e Estrutura do Projeto

O projeto utiliza arquitetura modular em **Vanilla JS**, sem dependência de build step obrigatório, organizada por responsabilidades:

```text
├── index.html                                         # Interface principal, modais e carregamento de scripts
└── js/
    ├── main.js                                        # Bootstrap, atalhos globais (ESC e clique fora)
    ├── constants/
    │   ├── config.js                                  # Configurações padrão, nomes de abas e dados iniciais
    │   └── firebaseConfig.js                          # Inicialização Firebase Auth, Firestore e cache offline
    ├── utils/
    │   ├── dataUtils.js                               # Normalização, datas Excel/ISO, sanitização e progresso
    │   ├── storageUtils.js                            # Catálogo centralizado e acesso seguro a localStorage/sessionStorage
    │   ├── uiUtils.js                                 # Escape HTML/JS, badges, cores e helpers de multisseleção
    │   └── eventBus.js                                # Barramento leve de eventos (pub/sub)
    ├── services/
    │   ├── firebaseService.js                         # Auth, listeners onSnapshot, transações e writeBatch
    │   ├── excelService.js                            # Leitura, geração (.xlsx 3 abas) e relatório de atrasos
    │   └── visaoExecutivaPdfService.js                # Prévia, impressão nativa e download PDF (html2pdf)
    └── controllers/
        ├── appController.js                           # Orquestrador central, persistência cloud e renderização sob demanda
        └── components/
            ├── executivoComponent.js                  # KPIs, Radar P0/P1 (Drag & Drop), Pipeline e Funil
            ├── tabelaComponent.js                     # Tabela paginada, filtros, colunas, resize, scroll e exportação
            ├── roadmapComponent.js                    # Timeline multi-ano, agrupamentos e barras de progresso
            ├── atrasosComponent.js                    # Regras de atraso por etapa/atividade e modal de relatório
            ├── atualizacaoMassaComponent.js           # Seleção em árvore (atividade/etapas), regras De × Para e lote
            ├── modaisComponent.js                     # Facade de modais + Exclusão e Preview Excel
            ├── atividadeFormComponent.js              # Formulários de Projetos/Pendências, etapas, checklist e rascunho
            ├── detalhesModalComponent.js              # Modal de detalhes, checklist interativo e edição rápida de etapa
            ├── configModalComponent.js                # Modal de configurações globais e tags dinâmicas
            ├── mesAnoPickerComponent.js               # Popup seletor de Mês/Ano
            ├── visaoExecutivaComponent.js             # Orquestrador da Visão Executiva, filtros, textos e riscos
            ├── visaoExecutivaSlidesRenderer.js        # Cálculo de SPI/métricas, tela de seleção, Status Report e Slides
            └── visaoExecutivaGanttRenderer.js         # Renderização do Gantt consolidado e detalhado por etapas
```

---

## Tecnologias Utilizadas

- **HTML5 & CSS3** com **Tailwind CSS** e **Font Awesome 6**
- **JavaScript (ES6+)** modularizado por componentes e serviços
- **Firebase SDK v10** (Authentication & Cloud Firestore com persistência offline)
- **SheetJS (`xlsx`)** para leitura e geração de planilhas Excel `.xlsx`
- **html2pdf.js** para exportação direta da apresentação executiva em PDF

---

## Como Executar

1. Configure as credenciais do seu projeto Firebase em `js/constants/firebaseConfig.js` e habilite **Authentication (E-mail/Senha)** e **Cloud Firestore**.
2. Sirva o diretório do projeto por um servidor HTTP local (ex.: extensão *Live Server* do VS Code ou `python -m http.server`) ou abra `index.html` em um navegador compatível.
3. Faça login com um usuário cadastrado no Firebase Authentication para sincronizar e operar o painel em tempo real.

---

## Direitos Autorais e Licença

**Todos os direitos reservados © 2026 Andre Amorim.**

Este software, incluindo seu código-fonte, arquitetura, layout e documentação, é de propriedade exclusiva de **Andre Amorim**. É proibida a reprodução, distribuição, modificação ou uso comercial total ou parcial sem autorização prévia e expressa do autor.
