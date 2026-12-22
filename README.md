# Prioridades dos Projetos BRG — Painel Executivo & Controle de Portfólio (`v5.0 Pro`)

Aplicação web em **JavaScript (Vanilla JS)** integrada ao **Firebase (Authentication + Cloud Firestore)**, **SheetJS (Excel `.xlsx`)** e **html2pdf.js** para gestão executiva de portfólio de projetos, acompanhamento de etapas sequenciais com dependências, gestão de pendências com checklist e vínculo a projetos, roadmap temporal multi-ano e geração de apresentações executivas em PDF.

> **Base de Conhecimento Oficial:** este documento consolida **todas as funcionalidades** e **todas as regras de negócio (`RN-01` a `RN-55`)** implementadas no código-fonte, servindo como referência funcional e técnica para manutenção, suporte e evolução do sistema.

---

## Sumário

- [Parte 1 — Funcionalidades do Sistema](#parte-1--funcionalidades-do-sistema)
  - [1.1 Autenticação e Sincronização em Nuvem (Firebase)](#11-autenticação-e-sincronização-em-nuvem-firebase)
  - [1.2 Painel Executivo (KPIs e Gargalos)](#12-painel-executivo-kpis-e-gargalos)
  - [1.3 Detalhe das Atividades (Tabela Avançada)](#13-detalhe-das-atividades-tabela-avançada)
  - [1.4 Gestão de Projetos e Trilha de Etapas Sequenciais](#14-gestão-de-projetos-e-trilha-de-etapas-sequenciais)
  - [1.5 Gestão de Pendências, Checklist e Vínculo com Projetos](#15-gestão-de-pendências-checklist-e-vínculo-com-projetos)
  - [1.6 Modal de Detalhes e Edição Rápida de Etapa](#16-modal-de-detalhes-e-edição-rápida-de-etapa)
  - [1.7 Atualização em Massa (De × Para)](#17-atualização-em-massa-de--para)
  - [1.8 Roadmap Estratégico (Timeline / Gantt)](#18-roadmap-estratégico-timeline--gantt)
  - [1.9 Relatório Executivo de Etapas Fora do Prazo](#19-relatório-executivo-de-etapas-fora-do-prazo)
  - [1.10 Visão Executiva de Portfólio e Exportação em PDF](#110-visão-executiva-de-portfólio-e-exportação-em-pdf)
  - [1.11 Importação e Exportação Excel (`.xlsx`)](#111-importação-e-exportação-excel-xlsx)
  - [1.12 Configurações Globais Dinâmicas](#112-configurações-globais-dinâmicas)
  - [1.13 Usabilidade, Navegação e Atalhos](#113-usabilidade-navegação-e-atalhos)
- [Parte 2 — Regras de Negócio (Base de Conhecimento)](#parte-2--regras-de-negócio-base-de-conhecimento)
  - [2.1 Identificação, Tipos de Registro e Integridade de Dados (`RN-01` a `RN-06`)](#21-identificação-tipos-de-registro-e-integridade-de-dados-rn-01-a-rn-06)
  - [2.2 Normalização, Sanitização e Datas (`RN-07` a `RN-10`)](#22-normalização-sanitização-e-datas-rn-07-a-rn-10)
  - [2.3 Progresso, Etapa Ativa e Transição Automática de Status (`RN-11` a `RN-16`)](#23-progresso-etapa-ativa-e-transição-automática-de-status-rn-11-a-rn-16)
  - [2.4 Formulários, Etapas Sequenciais, Dependências e Vínculo Projeto ↔ Pendência (`RN-17` a `RN-23`)](#24-formulários-etapas-sequenciais-dependências-e-vínculo-projeto--pendência-rn-17-a-rn-23)
  - [2.5 KPIs e Painel Executivo (`RN-24` a `RN-27`)](#25-kpis-e-painel-executivo-rn-24-a-rn-27)
  - [2.6 Apontamento de Atrasos e Etapas Fora do Prazo (`RN-28` a `RN-31`)](#26-apontamento-de-atrasos-e-etapas-fora-do-prazo-rn-28-a-rn-31)
  - [2.7 Filtros da Tabela e Exportação Personalizada (`RN-32` a `RN-35`)](#27-filtros-da-tabela-e-exportação-personalizada-rn-32-a-rn-35)
  - [2.8 Atualização em Massa De × Para (`RN-36` a `RN-39`)](#28-atualização-em-massa-de--para-rn-36-a-rn-39)
  - [2.9 Roadmap Estratégico (`RN-40` a `RN-43`)](#29-roadmap-estratégico-rn-40-a-rn-43)
  - [2.10 Visão Executiva — RAG, SPI, Realizações, Próximos Passos e PDF (`RN-44` a `RN-51`)](#210-visão-executiva--rag-spi-realizações-próximos-passos-e-pdf-rn-44-a-rn-51)
  - [2.11 Configurações Globais e Importação Excel (`RN-52` a `RN-55`)](#211-configurações-globais-e-importação-excel-rn-52-a-rn-55)
- [Modelo de Dados e Persistência](#modelo-de-dados-e-persistência)
- [Arquitetura e Estrutura do Projeto](#arquitetura-e-estrutura-do-projeto)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Como Executar](#como-executar)
- [Direitos Autorais e Licença](#direitos-autorais-e-licença)

---

## Parte 1 — Funcionalidades do Sistema

### 1.1 Autenticação e Sincronização em Nuvem (Firebase)
- **Login corporativo** com e-mail e senha via Firebase Authentication, com tratamento amigável de erros (`credenciais inválidas`, `muitas tentativas`) e botão de encerramento de sessão (*Logout*).
- **Indicador de conexão em tempo real** no cabeçalho e rodapé, exibindo o e-mail conectado, animação durante gravações pendentes e horário da última sincronização (`kpiUltimoSync`).
- **Sincronização em tempo real (`onSnapshot`)** nas coleções de atividades e configurações entre múltiplos usuários conectados simultaneamente.
- **Cache offline com sincronização entre abas** (`enablePersistence({ synchronizeTabs: true })`), permitindo continuidade operacional em oscilações de rede.
- **Geração atômica de IDs sequenciais** via transação em `counters/atividades`, evitando colisões em envios simultâneos.
- **Auditoria automática** de timestamp (`_updatedAt`) e usuário responsável (`atualizadoPor`) em todas as operações de escrita.
- **Gravações otimizadas em lote (`writeBatch`)** em fatias de até 450 documentos para importações, atualizações em massa e recálculo seletivo de configurações.

### 1.2 Painel Executivo (KPIs e Gargalos)
- **4 Cards de KPIs globais em tempo real**:
  - **Total de Atividades** e **Taxa de Conclusão (%)**;
  - **Prioridades Críticas P0 / P1 Ativas** (clicável para filtrar diretamente na tabela);
  - **Em Andamento / Bloqueadas**;
  - **Fora do Prazo** (clicável para abrir o Relatório Executivo de Atrasos).
- **Radar de Demandas Críticas (P0 e P1)**:
  - Lista demandas críticas ativas com destaque visual de posição (`#1`, `#2`, demais), prazo, responsável e atalho para detalhes.
  - **Reordenação personalizada** via **Drag & Drop** ou setas (cima/baixo), com persistência da ordem por navegador em `localStorage`.
- **Pipeline Interativo por Status**:
  - Pílulas dinâmicas para cada status configurado com contador de registros, visualização rápida das atividades do status selecionado e botão de atalho para abrir o filtro correspondente na tabela.
- **Pipeline do Ciclo da Demanda (Funil de Etapas)**:
  - Distribuição física dos projetos ativos pelas Macro Etapas cadastradas, exibindo peso percentual, quantidade e participação (%) no portfólio.
- **Progresso por Projetos / Frentes**:
  - Exibe para cada frente a contagem de concluídas/total e a média percentual de progresso com barra visual.

### 1.3 Detalhe das Atividades (Tabela Avançada)
- **Visualização hierárquica (Projetos e Pendências)**:
  - Identificação visual de **Pendências** com badge dedicado, badge clicável do **Projeto Vinculado (`#ID`)** na linha da pendência e contador clicável de **pendências vinculadas (`N pend.`)** na linha do projeto.
  - **Expansão sanfonada de etapas** diretamente sob a linha do projeto, com sub-tabela detalhada (ordem, fase, título, responsável, prioridade, datas, situação, observações e botão de edição rápida da etapa).
  - **Redimensionamento livre de colunas** por arraste com salvamento automático de larguras em `localStorage`.
  - **Cabeçalho fixo (`thead`)** e **rolagem encadeada**: ao descer a página na aba de atividades (em telas ≥ 640×540), o header e os KPIs recolhem para maximizar a área útil da tabela entre a barra de ações e o rodapé.
- **Busca e Filtros Combinados**:
  - Busca instantânea (com *debounce* de 180 ms) em ID, Tipo, Título, Responsável, Desenvolvedor, Frente, Área, Equipe e Observações.
  - Modal de filtros combinados por: **Tipo (Projeto / Pendência)**, **Cadeia de Valor (Pai)**, **Projetos / Frentes**, **Área**, **Equipe**, **Prioridade** (incluindo atalho **P0 e P1 Críticas**), **Status (multisseleção)**, **Período (data início e fim)** e **Fora do Prazo**.
  - **Chips de filtros ativos** com contador no botão de filtros, remoção individual por chip e botão de limpeza completa.
- **Paginação configurável**: 10, 25, 50, 100 itens por página ou exibição completa (`todos`).
- **Ações por linha**: abrir Detalhes, editar atividade completa e excluir registro (com modal de confirmação).

### 1.4 Gestão de Projetos e Trilha de Etapas Sequenciais
- **Formulário em abas (Projetos e Pendências)** com IDs e estados de edição completamente independentes entre si.
- **Metadados completos do Projeto**: ID, Título, Cadeia de Valor (Pai), Projeto/Frente, Área, Equipe, Prioridade, Status, Responsável, Time Técnico (**Líder Tech Protheus**, **Líder Tech Webtrade**, **Desenvolvedor**), Prazo Início, Prazo Programado, Conclusão Efetiva e Progresso (%).
- **Trilha de Etapas Sequenciais**:
  - Cadastro de múltiplas etapas com: **Título da Etapa**, **Macro Etapa**, **Subetapa**, **Prioridade** (com alerta visual para etapas críticas P0/P1), **Responsável**, **Data Início**, **Data Programada**, **Dt Replanejada** (opcional — ao preenchê-la, a etapa é sinalizada como em atraso), **Data de Entrega**, **Checkbox de Conclusão**, **Observações** (até 500 caracteres) e **Vínculo de Dependência**.
  - **Dependências entre etapas**: suporte a vínculo **Predecessora (Depende de)** ou **Antecessora (Libera)** apontando para outra etapa da mesma atividade ou de qualquer outra atividade cadastrada.
  - Reordenação de etapas (setas cima/baixo), adição sequencial assistida e remoção individual.
- **Seletor personalizado de Mês/Ano** restrito aos anos configurados no sistema, com atalhos *Mês atual*, *Limpar* e *Fechar*.
- **Salvamento automático de rascunho** em `sessionStorage` a cada alteração, restaurando o formulário automaticamente após atualização acidental da página (F5).

### 1.5 Gestão de Pendências, Checklist e Vínculo com Projetos
- **Cadastro e edição de Pendências** com ID próprio independente, Título, Projeto Associado (opcional), Cadeia de Valor, Frente, Área, Status, Responsável, Prioridade, Data Programada, Data Final e Observações (até 500 caracteres).
- **Vínculo Bidirecional Projeto ↔ Pendência (`projetoId`)**:
  - Permite vincular uma ou mais pendências a um Projeto específico ou mantê-las avulsas.
  - Ao abrir um Projeto para edição, a aba **Pendências** exibe um painel com badges de contagem, lista clicável de todas as pendências vinculadas àquele projeto (com status e progresso %) e botão para criar uma nova pendência já vinculada herdando a classificação do projeto.
  - Permite alternar entre a aba do Projeto e suas Pendências sem risco de sobrescrever o Projeto.
- **Lista de Verificação (Checklist)**:
  - Adição ilimitada de itens (até 200 caracteres cada), edição inline do texto, remoção e marcação de conclusão com barra e badge de progresso (`feitas/total • %`).
  - Marcação interativa ao vivo diretamente pela **Modal de Detalhes**, com recálculo imediato de progresso/status e persistência automática no Firebase.

### 1.6 Modal de Detalhes e Edição Rápida de Etapa
- **Visão consolidada da atividade**: metadados, progresso visual, time técnico (para Projetos), observações, checklist interativo (para Pendências), atalho clicável para o **Projeto Vinculado** (em Pendências) e lista de **Pendências Vinculadas** (em Projetos).
- **Filtro interno de etapas**: busca por texto, filtro por **Prioridade** (incluindo *Críticas* e *Sem prioridade*) e filtro por **Fase / Macro Etapa**, com contador dinâmico de etapas e etapas críticas.
- **Modal de Edição Rápida de Etapa Individual**: permite editar todos os campos de uma etapa específica (título, fase, subetapa, prioridade, responsável, dependência, datas incluindo **Dt Replanejada**, conclusão e observações) diretamente da tabela expandida, recalculando automaticamente o projeto e sincronizando no Firebase.

### 1.7 Atualização em Massa (De × Para)
- **Seleção granular em árvore (Atividade → Etapas)**:
  - Permite selecionar atividades completas ou expandir e marcar/desmarcar **etapas específicas** (com checkbox indeterminado na atividade pai).
  - Busca instantânea tanto por dados da atividade quanto por dados internos das etapas (expandindo automaticamente atividades cujas etapas correspondam à busca).
  - Atalhos rápidos: *Expandir/Recolher etapas*, *Filtradas da tabela*, *Todas* e *Limpar*.
- **Construtor de múltiplas regras De × Para**:
  - **Nível Atividade**: Cadeia de Valor, Projetos, Área, Equipe, Status Geral, Prioridade, Responsável, Líder Tech Protheus, Líder Tech Webtrade, Desenvolvedor, Data Início, Prazo Programado e Conclusão Efetiva.
  - **Nível Etapa**: Situação da Etapa (Pendente/Concluída), Macro Etapa, Subetapa, Prioridade da Etapa, Responsável da Etapa, Data Início, Data Programada, **Dt Replanejada** e Data de Entrega.
  - Condição **De**: *Qualquer valor*, *(Vazio / Não preenchido)* ou valor específico existente nas configurações/banco.
  - Ação **Para**: novo valor ou limpeza do campo (vazio).
- **Simulação prévia obrigatória**: lista quantas alterações e atividades serão impactadas (exibindo até 40 pré-visualizações `de → para`) antes de liberar o botão de confirmação em lote único (`writeBatch`).

### 1.8 Roadmap Estratégico (Timeline / Gantt)
- **3 modos de agrupamento**: por **Frente/Projeto**, por **Equipe** ou **Lista Direta (Plano)**.
- **Horizonte temporal multi-ano dinâmico**: seleção múltipla dos anos configurados, cabeçalho com Anos, Trimestres (`Q1`–`Q4`), Meses (`Jan`–`Dez`) e destaque visual do trimestre/mês atual com botão/ação de centralização em **Hoje**.
- **Filtros dedicados**: Cadeia de Valor (Pai), Frentes, Prioridades (multisseleção) e Status.
- **Expansão de etapas na timeline**: exibe sub-linhas por etapa com barras coloridas por fase/conclusão e peso percentual.
- **Indicadores visuais**: barras com preenchimento proporcional de progresso, borda pontilhada e setas de *carry-over* (`◀` / `▶`) quando ultrapassam o horizonte visível e badge **Virada de Ano**.
- **Coluna lateral redimensionável** (180 px a 800 px, persistida em `localStorage`) e barra de rolagem horizontal superior sincronizada com cabeçalho e grade.

### 1.9 Relatório Executivo de Etapas Fora do Prazo
- Consolida automaticamente todas as **etapas replanejadas (`Dt Replanejada` preenchida)**, **etapas vencidas** (com contagem exata de dias de atraso) e **etapas sem data programada** (ou com data inválida), incluindo Pendências com prazo vencido ou ausente.
- Exibe resumo com total de apontamentos, **média de dias de atraso** e contagem de etapas replanejadas/sem data.
- Cards detalhados com selos de atraso/replanejamento, link direto para a Modal de Detalhes da atividade, botão para aplicar o filtro *Fora do Prazo* na tabela e **exportação dedicada para Excel** (`Relatorio_Etapas_Atrasadas_YYYY-MM-DD.xlsx`) incluindo as colunas `Replanejada` e `Dt_Replanejada`.

### 1.10 Visão Executiva de Portfólio e Exportação em PDF
- **Tela de Seleção de Escopo**:
  - Filtro de **Período** (Data Início e Data Fim);
  - Multisseleção de **Cadeias de Valor**, **Status (exclusivo para os Slides 2 e 3)** e **Frentes do Portfólio** com contadores em tempo real;
  - Checkbox opcional para incluir atrasos automaticamente na seção de Riscos / Pontos de Atenção.
- **Apresentação Interativa em 3 Slides**:
  - **Slide 1 — Status Report (RAG & SPI)**: Status Geral do portfólio, barra de Evolução (Real vs. marca Planejada), progresso individual por Frente, 3 cards de controle (*Cronograma*, *Entregas %*, *Riscos/Atenção*), **Resumo Executivo (Overview)** editável, **Realizações** editáveis, **Próximos Passos** editáveis e gestão completa (adicionar, editar, remover) de **Riscos / Pontos de Atenção / Impedimentos**.
  - **Slide 2 — Cronograma Executivo (Gantt)**: visão consolidada das iniciativas filtradas por status, com linha vertical **Hoje**, legenda de cores e checkboxes individuais (*Todas / Limpar*) para decidir quais atividades aparecem na apresentação e no PDF.
  - **Slide 3 — Gantt com Detalhamento de Etapas**: espelha as iniciativas marcadas no Slide 2 com expansão/recolhimento individual ou global (*Expandir / Recolher*) das etapas, destacando etapas concluídas, pendentes e atrasadas.
  - Filtro rápido de Status diretamente na barra superior da apresentação para atualizar os Slides 2 e 3 sem voltar à tela de seleção.
- **Exportação para PDF (Modo Paisagem)**:
  - Gera **Pré-visualização em tela cheia** (Slide 1 + Slide 2 limpos de botões e linhas ocultadas).
  - Oferece **Salvar como PDF / Imprimir** (diálogo nativo do navegador, 100% vetorial em paisagem) e **Baixar Arquivo (`.pdf`)** direto via `html2pdf.js` (A4 paisagem, com fallback automático para impressão nativa).

### 1.11 Importação e Exportação Excel (`.xlsx`)
- **Exportação Filtrada da Tabela (`Atividades_BRG_YYYY-MM-DD.xlsx`)**:
  - Respeita todos os filtros ativos na tabela e permite configurar via modal exatamente quais colunas de **Atividade** (19 opções) e de **Etapas** (12 opções, incluindo **Dt Replanejada**) compõem a planilha, com persistência das preferências em `localStorage` e botão *Restaurar Padrão*.
- **Backup Completo em 3 Abas (`Projetos_BRG_Backup.xlsx`)**:
  - `tb_Atividades` (28 colunas, incluindo `Tipo`, `Projeto_Vinculado_ID` e `Dt_Replanejada`);
  - `tb_Detalhes_ID` (29 colunas, incluindo `Dt_Replanejada`, `Trilha_Etapas_Ciclo` e `Checklist_Pendencia` serializados em JSON);
  - `tb_Configuracoes` (todos os parâmetros, listas e pesos).
- **Importação de `.xlsx` para o Firebase**:
  - Leitura via **File System Access API** com fallback automático para `<input type="file">`, reconhecimento de nomes de colunas legados, sanitização e carga em lote no Firestore.
- **Prévia tabular estilo Excel** (componente pronto para inspeção das 3 abas `tb_Atividades`, `tb_Detalhes_ID` e `tb_Configuracoes`).

### 1.12 Configurações Globais Dinâmicas
- Gerenciamento centralizado e sincronizado em nuvem de:
  - **Nome da Organização** e **Ciclo Ativo** (atualizam imediatamente o cabeçalho e o sub-header);
  - **Status** (adicionar, renomear com propagação em cascata, reordenar e remover);
  - **Prioridades** (adicionar e remover);
  - **Etapas e Pesos (%)** (adicionar, editar peso manual `0–100%`, reordenar, remover e **distribuição automática linear** de `0%` a `100%`);
  - **Subetapas**, **Cadeias de Valor (Pai)**, **Projetos / Frentes**, **Áreas**, **Equipes** e **Anos do Roadmap**.
- Opção para **recalcular automaticamente** o progresso das atividades existentes com os novos pesos ao salvar.

### 1.13 Usabilidade, Navegação e Atalhos
- **Tecla `ESC` hierárquica**: fecha dropdowns abertos e apenas a modal/popup mais ao topo da pilha (evitando fechamento em cascata).
- **Clique fora (*click-outside*)**: fecha automaticamente dropdowns globais, popup seletor de Mês/Ano e modais pelo backdrop.
- **Renderização sob demanda (*lazy view invalidation*)**: alterações de dados atualizam os KPIs globais e re-renderizam apenas a aba ativa, marcando as abas ocultas para atualização ao alternar.
- **Notificações Toast** (`sucesso`, `erro`, `info`) com desaparecimento automático em 3,2 segundos.

---

## Parte 2 — Regras de Negócio (Base de Conhecimento)

### 2.1 Identificação, Tipos de Registro e Integridade de Dados (`RN-01` a `RN-06`)

- **`RN-01` — Separação estrita entre Projeto e Pendência**:
  - Toda atividade possui `tipo` igual a `'Projeto'` (padrão) ou `'Pendência'` (qualquer valor iniciado por `pend`, case-insensitive).
  - Projetos possuem `projetoId = ''`, `equipe` (padrão `'Desenvolvimento'`), time técnico e `etapasCiclo`.
  - Pendências possuem `etapa = ''`, `etapasCiclo = []`, `equipe = ''`, `prazoInicio = ''`, time técnico vazio, `checklistPendencia` (array) e `projetoId` opcional referenciando um Projeto pai.
- **`RN-02` — Proibição de conversão ou sobrescrita entre tipos**:
  - É terminantemente bloqueado (tanto no formulário quanto nas transações do `FirebaseService`) sobrescrever um **Projeto** (ou qualquer documento que possua etapas em `etapasCiclo`) ao salvar uma **Pendência**, bem como converter diretamente uma **Pendência** em **Projeto** (erro `BLOQUEIO_INTEGRIDADE`).
  - No formulário de edição, `projetoEditandoId` e `pendenciaEditandoId` são mantidos em variáveis independentes e nunca podem apontar para o mesmo ID.
  - O ID de uma Pendência vinculada nunca pode ser igual ao `projetoId` ao qual está associada.
- **`RN-03` — Geração atômica de IDs sequenciais**:
  - Novos registros recebem IDs numéricos sequenciais começando em `101`.
  - No envio ao Firebase, o próximo ID é calculado em transação sobre `counters/atividades` como `Math.max(ultimoBanco, maxLocal) + 1`, com até **20 verificações consecutivas anti-colisão** na coleção `atividades` para garantir unicidade absoluta mesmo após importações ou edições simultâneas.
  - Na criação de novos registros (`apenasCriar: true`), se o ID já existir no Firestore, a operação é rejeitada com erro `ID_JA_EXISTE`.
- **`RN-04` — Fallback offline e rollback otimista**:
  - Erros de integridade (`BLOQUEIO_INTEGRIDADE`) ou colisão (`ID_JA_EXISTE`) nunca caem em fallback offline.
  - Em indisponibilidade de rede (`unavailable`), o serviço valida integridade contra o cache local do Firestore antes de enfileirar a gravação offline.
  - Caso a gravação na nuvem falhe ao salvar um Projeto ou Pendência, a alteração feita em memória é desfeita automaticamente (rollback para o estado anterior).
- **`RN-05` — Carga inicial automática (Seed) e exclusão permanente**:
  - Na primeira sincronização após o login, se a coleção `atividades` estiver vazia e sem gravações pendentes, o sistema importa automaticamente os registros de exemplo (`dadosIniciaisMock`) e as configurações padrão (`configuracoesPadrao`).
  - A exclusão de uma atividade remove permanentemente o documento correspondente no Firestore.
- **`RN-06` — Auditoria e limites de campo**:
  - Toda gravação registra automaticamente `_updatedAt` (timestamp em milissegundos) e `atualizadoPor` (e-mail ou UID do usuário autenticado; fallback `'sistema'`).
  - Campos de texto livre possuem sanitização e limites rígidos: `observacoes`, `etapaObs` e `etapa.obs` são limitados a **500 caracteres**; cada item de `checklistPendencia` é limitado a **200 caracteres** (itens vazios são descartados).

---

### 2.2 Normalização, Sanitização e Datas (`RN-07` a `RN-10`)

- **`RN-07` — Sanitização de acentuação corrompida legada**:
  - Strings oriundas de planilhas ANSI/ASCII corrompidas são corrigidas automaticamente (`"N o"` → `"Não"`, `"Produ o"` → `"Produção"`, `"Conclu do"` → `"Concluído"`, `"Opera es"` → `"Operações"`, `"Cr tica"` → `"Crítica"`, `"M dia"` → `"Média"`, `"autentica o"` → `"autenticação"`) e caracteres inválidos (`\uFFFD`) são removidos.
- **`RN-08` — Normalização de Status e Prioridades**:
  - **Status**: `"A Fazer"` / `"não iniciado"` → `'Não iniciado'`; variações com `"andamento"`/`"curso"` → `'Em Andamento'`; `"revis"` → `'Em Revisão'`; `"bloque"` → `'Bloqueado'`; `"conclu"`/`"finaliz"` → `'Concluído'`; `"cancel"` → `'Cancelado'`. Status customizados que não coincidam com esses padrões são preservados integralmente.
  - **Prioridade**: prefixos `P0`, `P1`, `P2`, `P3` são padronizados para `'P0 - Crítica'`, `'P1 - Alta'`, `'P2 - Média'` e `'P3 - Baixa'` (fallback `'P2 - Média'`).
- **`RN-09` — Normalização de Etapas**:
  - `"A Fazer"` é convertida em `'Planejamento'` e removida da lista de etapas configuradas; `"nao iniciado"` → `'Não iniciado'`; `"ag producao"` → `'Ag Produção'`; `"em producao"` → `'Em produção'`; `"nenhuma"+"conclu"` → `'Nenhuma / Concluído'`.
  - Etapas sem peso numérico válido recebem pesos padrão por nome: `Planejamento`/`Não iniciado` = `0%`, `Dev` = `20%`, `QA` = `50%`, `UAT` = `75%`, `Ag Produção` = `90%`, `Em produção`/`Concluído` = `100%`, demais = `50%`.
- **`RN-10` — Interpretação e normalização de datas**:
  - O sistema aceita datas em formato ISO (`YYYY-MM-DD`), Mês/Ano (`YYYY-MM`, `MM/YYYY`, `MM/YY`), brasileiro (`DD/MM/YYYY`), objeto `Date` e **número serial do Excel** (`30001` a `89999`, base `25569`).
  - Datas informadas apenas como Mês/Ano são convertidas por `normalizarDataFimMes` para o **último dia real daquele mês** (`YYYY-MM-DD`, considerando anos bissextos).

---

### 2.3 Progresso, Etapa Ativa e Transição Automática de Status (`RN-11` a `RN-16`)

- **`RN-11` — Regra de progresso de Pendências**:
  - Se `status === 'Concluído'` **ou** `conclusao` preenchida → `progresso = 100%`.
  - Senão, se `checklistPendencia.length > 0` → `progresso = Math.round((itensConcluidos / totalItens) * 100)`.
  - Senão → `progresso = 0%`.
  - `etapa` é sempre vazia (`''`).
- **`RN-12` — Regra de progresso e etapa ativa de Projetos**:
  - Se `status === 'Concluído'` → `progresso = 100%` (mantendo `etapa` normalizada, fallback `'Em produção'`).
  - Se o Projeto possuir `etapasCiclo` (trilha de etapas):
    - Uma etapa é considerada concluída se `etapa.concluida === true` **ou** `etapa.dataEntrega` não vazia;
    - `progresso = Math.round((etapasConcluidas / totalEtapas) * 100)`;
    - `etapa` ativa = nome normalizado da **primeira etapa não concluída** (ou da última etapa caso todas estejam concluídas).
  - Se o Projeto **não** possuir `etapasCiclo` (modo legado): `progresso` assume o **peso percentual (`0–100%`)** configurado para a etapa atual.
- **`RN-13` — Transição automática de status por etapas do Projeto**:
  - Ao recalcular etapas (no formulário, na edição rápida de etapa ou na atualização em massa), se **100% das etapas** forem concluídas, o status do projeto muda automaticamente para `'Concluído'`.
  - Se houver conclusão parcial (`> 0` e `< 100%`) e o status estiver `'Não iniciado'` ou `'Concluído'`, o status muda automaticamente para `'Em Andamento'`.
  - Na edição rápida de etapa individual, se um projeto estava `'Concluído'` e uma etapa for reaberta, o status retorna automaticamente para `'Em Andamento'`.
- **`RN-14` — Transição automática de status por checklist da Pendência**:
  - Tanto no formulário quanto na marcação ao vivo na Modal de Detalhes:
    - `100%` dos itens marcados → status passa para `'Concluído'`;
    - Conclusão parcial (`feitas > 0`) estando `'Não iniciado'` ou `'Concluído'` → status passa para `'Em Andamento'`;
    - `0%` saindo de `'Concluído'` → status passa para `'Em Andamento'`.
- **`RN-15` — Sincronização entre Conclusão da Etapa e Data de Entrega**:
  - Marcar uma etapa como concluída preenche automaticamente `dataEntrega` com a data atual (`YYYY-MM-DD`) se estiver vazia.
  - Informar uma `dataEntrega` marca automaticamente `concluida = true`.
  - Desmarcar conclusão na Edição Rápida de Etapa ou na Atualização em Massa limpa `dataEntrega`.
- **`RN-16` — Propagação da etapa ativa para campos resumo do Projeto**:
  - Ao salvar um Projeto com `etapasCiclo` (ou editar etapas individualmente / em massa), os campos de resumo (`etapa`, `etapaDataInicio`, `etapaInicio`, `etapaReplanejada`, `etapaFim`, `etapaObs`) recebem automaticamente os dados da etapa ativa (primeira não concluída, ou última se todas concluídas).

---

### 2.4 Formulários, Etapas Sequenciais, Dependências e Vínculo Projeto ↔ Pendência (`RN-17` a `RN-23`)

- **`RN-17` — Campos obrigatórios e flexibilização para Backlog**:
  - **Projeto**: exige `ID`, `Título`, `Responsável`, `Prazo Início` e `Prazo Programado`. **Exceção**: quando o status contém `"backlog"` (ignorando acentos, espaços, hifens e underscores), `Prazo Início` e `Prazo Programado` tornam-se opcionais.
  - **Pendência**: exige apenas `Título` e `Responsável`. Se houver texto digitado no campo de novo item de checklist ainda não adicionado no momento do clique em salvar, o item é incorporado automaticamente ao checklist antes da gravação.
- **`RN-18` — Regra de desbloqueio e sugestão de próxima etapa**:
  - Todo Projeto no formulário mantém no mínimo **1 etapa** (o botão de remoção só aparece quando há mais de 1 etapa).
  - O botão **Adicionar Próxima Etapa** só é habilitado quando a última etapa atual está **concluída** ou possui **Título preenchido**.
  - Ao adicionar uma nova etapa, o sistema sugere automaticamente a próxima Macro Etapa da lista configurada e utiliza a `dataEntrega` da etapa anterior (ou a data de hoje) como `dataInicio` e `dataProgramada` sugeridas.
- **`RN-19` — Regra de dependências entre etapas**:
  - Cada etapa pode ter vínculo `'PREDECESSORA'` (*Depende de*) ou `'ANTECESSORA'` (*Libera*) com uma atividade e uma etapa alvo.
  - Limpar o tipo de dependência zera automaticamente os campos de atividade e etapa relacionada.
  - Na edição rápida de etapa, a própria etapa em edição é filtrada da lista para evitar auto-dependência.
- **`RN-20` — Regras de vínculo Projeto ↔ Pendência no formulário**:
  - Ao abrir um **Projeto** para edição, a aba *Pendências* carrega automaticamente sua primeira pendência não concluída (ou a primeira cadastrada); se não houver nenhuma, prepara o formulário para criar uma **Nova Pendência** já vinculada ao projeto herdando Cadeia de Valor, Frente, Área e Prioridade.
  - Ao abrir uma **Pendência vinculada**, a aba *Projetos* carrega o projeto pai somente para visualização/edição independente; ao abrir uma **Pendência avulsa** (sem `projetoId`), a aba *Projetos* fica desabilitada até que um Projeto Associado seja selecionado.
  - Desvincular o projeto durante a edição de uma pendência desassocia a aba *Projetos* sem alterar o projeto original.
- **`RN-21` — Preservação de valores descontinuados e inclusão automática**:
  - Dropdowns de **cadastro/edição** exibem apenas opções ativas nas Configurações. Se um registro legado possuir um valor já removido das Configurações, essa opção aparece exclusivamente para aquele registro com o sufixo **`(Descontinuado)`**.
  - Dropdowns de **filtro** sempre incluem valores ativos + valores presentes na base de dados para permitir consulta e reclassificação.
  - Ao salvar um registro com novo valor de Cadeia de Valor, Frente, Área ou Equipe ainda ausente na lista de configurações, ele é adicionado à lista em memória.
- **`RN-22` — Rascunho automático de sessão**:
  - Qualquer edição nos formulários de Projeto ou Pendência grava um snapshot completo em `sessionStorage` (`brg_formulario_rascunho`), incluindo etapas e checklist.
  - Se a página for recarregada com a modal aberta, o rascunho é restaurado automaticamente (garantindo que IDs de Projeto e Pendência não colidam). Fechar ou salvar limpa o rascunho.
- **`RN-23` — Regra de escolha de ID no envio**:
  - Em **criação**: se o usuário mantiver o ID sugerido, deixar vazio ou informar um ID já existente localmente, o sistema solicita novo ID atômico ao Firebase; se informar manualmente um ID livre customizado, respeita o ID informado e atualiza o contador caso seja maior que `ultimoId`.
  - Em **edição**: o ID original (`projetoEditandoId` ou `pendenciaEditandoId`) é sempre preservado.

---

### 2.5 KPIs e Painel Executivo (`RN-24` a `RN-27`)

- **`RN-24` — Cálculo dos KPIs globais**:
  - **Total de Atividades**: contagem total de documentos em memória (Projetos + Pendências).
  - **Taxa de Conclusão**: `total > 0 ? Math.round((concluídas / total) * 100) : 0`.
  - **Prioridades Críticas P0 / P1 Ativas**: somente registros cuja prioridade contenha `P0` ou `P1` **e** cujo status normalizado seja `'Em Andamento'` ou `'Não iniciado'`.
  - **Em Andamento / Bloqueadas**: contagens separadas pelos respectivos status normalizados.
  - **Fora do Prazo**: total de apontamentos retornados pelo motor de atrasos (`RN-28` a `RN-31`).
- **`RN-25` — Radar de Demandas Críticas (P0/P1)**:
  - Exibe exatamente o mesmo universo do KPI de P0/P1 Ativas (`Em Andamento` ou `Não iniciado`).
  - A ordenação respeita primeiro os IDs salvos em `brg_radar_ordem_personalizada` (`localStorage`) e anexa novas demandas críticas ao final; IDs que deixaram de ser críticos/ativos são removidos da lista salva automaticamente.
- **`RN-26` — Funil de Etapas do Ciclo**:
  - Considera **apenas Projetos** (exclui registros do tipo `'Pendência'`).
  - Cada barra representa a quantidade e o percentual (`Math.round((qtdEtapa / totalProjetos) * 100)`) de projetos cuja etapa ativa atual corresponde àquela etapa configurada.
- **`RN-27` — Progresso por Projetos / Frentes**:
  - Consolida todas as frentes configuradas mais eventuais frentes presentes na base.
  - Exibe `concluídas / total` e a média aritmética arredondada do campo `progresso` de todas as atividades da frente.

---

### 2.6 Apontamento de Atrasos e Etapas Fora do Prazo (`RN-28` a `RN-31`)

- **`RN-28` — Atividades excluídas do controle de atrasos**:
  - Qualquer atividade cujo status (bruto ou normalizado, sem acentos/espaços) contenha **`bloque`**, **`conclu`**, **`finaliz`**, **`backlog`** ou **`cancel`** é totalmente desconsiderada e nenhuma de suas etapas gera apontamento.
- **`RN-29` — Etapas excluídas do controle de atrasos**:
  - Etapas concluídas (`concluida === true`, `dataEntrega` preenchida, ou `etapa.status` contendo `conclu`/`finaliz`) não geram apontamento.
  - Etapas sob impedimento ou exceção — cujo `status`, `nome` ou `titulo` contenha **`impediment`**, **`backlog`** ou **`cancel`** — são ignoradas.
- **`RN-30` — Condições de apontamento (Projetos, Etapas Replanejadas e Pendências)**:
  - Em **Projetos**, avalia-se cada etapa da `etapasCiclo` (ou a etapa única legada). Em **Pendências**, avalia-se uma etapa virtual `'Pendência'` usando `prazo` como data programada e `conclusao` como entrega.
  - Gera apontamento quando ocorrer **uma das três condições**:
    1. **Dt Replanejada preenchida (`replanejada = true`)**: **sempre consta como atraso**, mesmo sendo replanejada para uma data futura. Se a Data Programada original já venceu (`dataProgramada < hoje`), contabiliza `diasAtraso` a partir da Data Programada original (ou da própria Dt Replanejada, se também vencida); se ainda não venceu, entra no relatório e no KPI como **`Replanejada (Em Atraso)`**.
    2. **Sem Data Programada**: data programada vazia ou inválida → marcada como `semData = true` (`diasAtraso = 0`).
    3. **Vencida (D+1)**: `dataProgramada < hoje (00:00:00)` → calcula `diasAtraso = Math.max(1, Math.floor((hoje - dataProgramada) / 86400000))`.
- **`RN-31` — Ordenação e média de atraso**:
  - O relatório ordena primeiro as etapas com atraso vencido (`diasAtraso > 0`, do maior para o menor atraso, priorizando replanejadas em empate), em seguida as etapas replanejadas antes do vencimento original e por último as etapas sem data programada.
  - A **média de atraso (em dias)** considera exclusivamente os itens vencidos (`diasAtraso > 0`), exibindo à parte o total de etapas replanejadas e sem data programada.

---

### 2.7 Filtros da Tabela e Exportação Personalizada (`RN-32` a `RN-35`)

- **`RN-32` — Convenção de multisseleção**:
  - Em todos os filtros multisseleção (Status da Tabela, Prioridades do Roadmap): array vazio `[]` representa **"Todos ativos"**; array `['NENHUM']` / `['NENHUMA']` funciona como sentinela para **"Nenhum selecionado"** (retornando zero registros). Marcar manualmente todos os itens volta o estado para `[]`.
- **`RN-33` — Filtro de período por intersecção de intervalos**:
  - Para cada atividade, obtém-se `inicioAtividade` (`prazoInicio || prazo || conclusao`) e `fimAtividade` (`prazo || conclusao || inicioAtividade`), invertendo se `inicio > fim`.
  - A atividade passa no filtro se houver **sobreposição** com o intervalo informado: `!(dFiltroInicio && fimAtividade < dFiltroInicio)` e `!(dFiltroFim && inicioAtividade > dFiltroFim)`. Atividades sem nenhuma data são excluídas quando o filtro de período está ativo.
- **`RN-34` — Escopo da busca textual e filtros combinados**:
  - Todos os filtros atuam em conjunção lógica (**AND**).
  - A busca textual (case-insensitive, debounce de 180 ms) verifica correspondência parcial em: `id`, `tipo`, `titulo`, `responsavel`, `desenvolvedor`, `cadeiaValor`, `area`, `equipe` e `observacoes`.
- **`RN-35` — Regras da Exportação Excel Filtrada**:
  - Exige ao menos **1 coluna de Atividade (Master)** selecionada; colunas de Etapas são opcionais.
  - Para **Projetos** com colunas de etapas selecionadas, exporta **1 linha por etapa** (repetindo as colunas da atividade e prefixando colunas da etapa com `[Etapa]`).
  - Para **Pendências** (ou quando nenhuma coluna de etapa é marcada), exporta **1 linha única** com as colunas de etapa em branco.
  - Na exportação, a prioridade é abreviada para o código (`P0`, `P1`, `P2`, `P3`), e etapas não concluídas com `Dt Replanejada` preenchida são exportadas com situação **`Replanejada (Atraso)`**. O schema salvo em `localStorage` possui migração automática (`v3`) para incluir colunas recém-introduzidas (`tipo`, `cadeiaValor`, `area`, `etapa`, `subetapa`, `dataReplanejada`).

---

### 2.8 Atualização em Massa De × Para (`RN-36` a `RN-39`)

- **`RN-36` — Pré-seleção e comportamento da árvore**:
  - Ao abrir a modal, o escopo pré-seleciona todas as atividades atualmente filtradas na tabela (ou todo o banco se não houver filtro) juntamente com todas as suas etapas; se houver até **5 atividades**, suas etapas já abrem expandidas.
  - Marcar/desmarcar uma atividade marca/desmarca todas as suas etapas; marcar apenas parte das etapas coloca o checkbox pai em estado **indeterminado** e retira a atividade do conjunto `idsSelecionados`.
  - **Regra de aplicação por nível**: regras de nível **Atividade** afetam apenas atividades com seleção completa (`idsSelecionados`); regras de nível **Etapa** afetam exclusivamente os índices de etapas marcados (`etapasSelecionadas`).
- **`RN-37` — Correspondência De × Para**:
  - Condição `De`: `'__QUALQUER__'` casa com qualquer valor; `'__VAZIO__'` casa apenas com valor vazio; demais valores fazem comparação exata case-insensitive.
  - Alterações onde `valorAtual === novoValor` são ignoradas (não poluem a simulação nem gravam documentos sem mudança).
- **`RN-38` — Simulação obrigatória e limite de prévia**:
  - O botão **Aplicar** permanece desabilitado até que o usuário execute a simulação e haja pelo menos 1 alteração prevista; qualquer edição na seleção ou nas regras invalida a simulação anterior.
  - A lista de prévia exibe os primeiros **40 itens** detalhados e sumariza o excedente.
- **`RN-39` — Efeitos colaterais ao aplicar em lote**:
  - Alterar `Situação da Etapa` para `'Concluída'` marca `concluida = true` e preenche `dataEntrega` com a data de hoje (se vazia); alterar para `'Pendente'` marca `concluida = false` e limpa `dataEntrega`.
  - Alterar `dataEntrega` atualiza automaticamente `concluida = Boolean(novoValor)`.
  - Se qualquer etapa de uma atividade foi alterada, o progresso é recalculado e, se todas as etapas estiverem concluídas, o status da atividade muda para `'Concluído'` (`progresso = 100%`).
  - Somente as atividades efetivamente alteradas são gravadas em `writeBatch` no Firestore.

---

### 2.9 Roadmap Estratégico (`RN-40` a `RN-43`)

- **`RN-40` — Horizonte temporal mínimo**:
  - O usuário deve manter **pelo menos 1 ano** selecionado. Caso os anos selecionados sejam removidos nas configurações, o Roadmap ajusta automaticamente para o ano corrente (se disponível) ou o primeiro ano configurado.
- **`RN-41` — Cálculo das datas efetivas da barra**:
  - `inicio = prazoInicio || etapaInicio || prazo` (normalizado via `normalizarDataFimMes`).
  - `fim = (status Concluído && conclusao) ? conclusao : (prazo || conclusao || inicio)`.
  - Se `inicio > fim`, o sistema inverte automaticamente as datas para evitar barras negativas.
- **`RN-42` — Visibilidade no horizonte e posicionamento**:
  - Uma atividade é exibida se **qualquer ano selecionado** estiver contido no intervalo `[anoIni .. anoFim]`.
  - A posição inicial considera fração proporcional do dia no mês (`(dia - 1) / 30`) e a largura mínima da barra é **2,5%** para garantir clicabilidade.
  - Quando a vigência ultrapassa o início ou o fim dos anos exibidos, aplicam-se os indicadores visuais de *carry-over* (`◀` e `▶ anoFim`). Quando `anoIni !== anoFim`, exibe o selo **`Virada de Ano`**.
- **`RN-43` — Cores e sub-linhas de etapas**:
  - Cores das barras por status: `Bloqueado` (vermelho), `Concluído` (verde), `Em Andamento` (azul), `Em Revisão` (roxo), `Cancelado` (cinza riscado/opaco), demais (cinza).
  - Sub-linhas das etapas usam `dataProgramada || dataInicio || inicioProjeto` até `dataEntrega` (se concluída), `dataReplanejada` (se replanejada em aberto — destacando a barra em vermelho com selo `Replan.`) ou o próprio mês programado; etapas concluídas sempre ficam verdes.

---

### 2.10 Visão Executiva — RAG, SPI, Realizações, Próximos Passos e PDF (`RN-44` a `RN-51`)

- **`RN-44` — Exclusão automática de Backlog**:
  - Toda iniciativa cujo status normalizado contenha **`backlog`** é automaticamente excluída das listas de frentes, contadores, métricas e slides da Visão Executiva.
- **`RN-45` — Isolamento de filtros entre Slides**:
  - **Slide 1 (Status Report RAG/SPI)**: **ignora** o filtro de Status para manter a fidelidade dos indicadores globais do portfólio; aplica Cadeias de Valor, Frentes e Período (por intersecção de intervalos).
  - **Slides 2 e 3 (Gantt Consolidado e Gantt Detalhado)**: respeitam o filtro de Status e o conjunto de checkboxes marcados no Slide 2 (`atividadesGanttSelecionadas`).
  - A escala de tempo dos Gantts recalcula-se dinamicamente com base nas iniciativas marcadas, garantindo janela mínima de **30 dias** e limite de segurança de **48 meses**.
- **`RN-46` — Fórmulas de PV, EV e SPI (Índice de Desempenho de Prazo)**:
  - Para cada iniciativa (na data de corte = hoje):
    - `EV` (*Earned Value*) = `progresso` real (`0` a `100`).
    - `PV` (*Planned Value*): `0` se `hoje < início`; `100` se `hoje >= fim`; durante a vigência: `Math.round((diasDecorridos / diasTotais) * 100)`. Se não houver datas válidas: `PV = EV` e `SPI = 1.0`.
    - `SPI` individual: se `PV === 0`, vale `1.2` quando `EV > 0` ou `1.0` caso contrário; se `PV > 0`, vale `EV / PV` (2 casas decimais).
  - Consolidado do portfólio/frente:
    - `progressoMedioReal = Math.round(somaEV / total)`
    - `progressoPlanejadoMedio = Math.round(somaPV / total)`
    - `spiGeral = (progressoPlanejadoMedio > 0) ? (progressoMedioReal / progressoPlanejadoMedio) : (progressoMedioReal > 0 ? 1.1 : 1.0)`.
- **`RN-47` — Semáforo RAG (Status Geral) e cores por Frente**:
  - **Status Geral**:
    - **`Em Risco` (Vermelho)**: `spiGeral < 0.85` **OU** existência de qualquer risco/ponto de atenção com impacto **`Alto`**;
    - **`Em Atenção` (Âmbar)**: `0.85 <= spiGeral < 0.95` (sem risco Alto);
    - **`Adiantado` (Índigo)**: `spiGeral >= 1.08` **E** `progressoMedioReal > progressoPlanejadoMedio`;
    - **`No Prazo` (Verde)**: demais situações.
  - **Barra de progresso de cada Frente**: Vermelho se `SPI < 0.80`; Âmbar se `0.80 <= SPI < 0.95`; Verde se `progressoMedio === 100%`; Azul nos demais casos. O prazo exibido da frente é a maior data entre `prazo` e `conclusao` de suas iniciativas (ou `TBD`).
- **`RN-48` — Regra de Realizações (Entregas no Período)**:
  - Considera atividades com status `'Concluído'` ou `progresso === 100%`, ordenadas da conclusão mais recente para a mais antiga (exibindo até **4 destaques**).
  - Quando há filtro de período ativo, valida rigorosamente a data de conclusão (`conclusao || etapaFim || última etapa com dataEntrega || prazo`) dentro do intervalo `[dataInicio .. dataFim]` e utiliza o cálculo automático (ignorando bullets customizados).
- **`RN-49` — Regra de Próximos Passos**:
  - Considera atividades não concluídas (`status !== 'Concluído' && progresso !== 100`).
  - Data de corte para classificar atraso = `filtroDataFimExec` (se preenchido) ou **hoje (`00:00`)**.
  - Avalia a data programada e a **Dt Replanejada** da primeira etapa pendente (fallback: `prazo || etapaInicio`): itens com `Dt Replanejada` preenchida ou com data programada anterior à data de corte são classificados como **Atrasados** (ordenados do mais antigo ao mais recente) e exibidos antes dos **Regulares** (ordenados pelos mais próximos de vencer), exibindo os **4 principais**.
  - O responsável do item prioriza o responsável da etapa pendente → responsável da atividade (exceto `'Não Atribuído'`) → desenvolvedor → `'Não informado'`.
- **`RN-50` — Riscos automáticos, manuais e textos customizados**:
  - A inclusão automática de atrasos como riscos vem **desmarcada por padrão** ao abrir a modal; quando marcada, deduplica por título da iniciativa e atribui impacto **`Alto`** para atividades `P0` e **`Médio`** para as demais.
  - Riscos manuais aceitam categorias `Ponto de Atenção`, `Risco` e `Impedimento`, impactos `Baixo`, `Médio` e `Alto`, e existem apenas na sessão da apresentação atual.
  - Edições manuais de **Overview**, **Realizações** (formato `Título | Data`) e **Próximos Passos** (formato `Título | Resp. - Data`) são salvas em `localStorage` e podem ser restauradas para o cálculo automático a qualquer momento.
- **`RN-51` — Regras de Prévia e Exportação PDF**:
  - A prévia de exportação exige ao menos 1 frente selecionada e compila **2 páginas em paisagem**: Página 1 = Slide 1 (dados globais) e Página 2 = Slide 2 (Gantt filtrado por status e contendo apenas as iniciativas marcadas nos checkboxes).
  - Controles interativos (botões de edição, formulário de risco, checkboxes do Gantt e linhas ocultadas) são removidos do clone antes da renderização.
  - O download direto via `html2pdf.js` gera `Apresentacao_Executiva_<slugMacros>_<YYYY-MM-DD>.pdf` (A4 paisagem, escala `1.5`); se falhar, aciona automaticamente o diálogo de impressão nativa.

---

### 2.11 Configurações Globais e Importação Excel (`RN-52` a `RN-55`)

- **`RN-52` — Restrições mínimas nas listas de configuração**:
  - É proibido remover o último item restante de: **Status**, **Prioridades**, **Etapas**, **Cadeias de Valor (Pai)**, **Projetos / Frentes**, **Equipes** e **Anos do Roadmap** (mínimo de 1 item em cada).
  - **Áreas** e **Subetapas** podem ser esvaziadas livremente.
  - **Anos do Roadmap** devem estar no intervalo válido de **`2000` a `2099`** e são mantidos sempre sem duplicatas e em ordem crescente.
- **`RN-53` — Distribuição de pesos das etapas e renomeação de status**:
  - Com o modo **Pesos Automáticos** ativo, adicionar, remover ou reordenar etapas recalcula todos os pesos linearmente de `0%` a `100%` pela fórmula `Math.round((idx / (total - 1)) * 100)` (ou `100%` quando houver apenas 1 etapa).
  - Editar manualmente o peso numérico (`0–100`) de qualquer etapa desativa automaticamente o modo de pesos automáticos.
  - Renomear um Status nas configurações propaga imediatamente o novo nome para todas as atividades em memória que utilizavam o nome antigo e atualiza o filtro ativo do Painel Executivo.
- **`RN-54` — Recálculo seletivo ao salvar configurações**:
  - Quando a opção *"Atualizar progresso das atividades existentes com os novos pesos"* está marcada, o sistema recalcula todas as atividades em memória, compara `progresso` e `etapa` com o estado anterior e envia em `writeBatch` para o Firestore **exclusivamente os documentos que sofreram alteração real**.
- **`RN-55` — Regras de Importação Excel (`.xlsx`)**:
  - Prioriza a aba `tb_Atividades` (fallback para `tb_Detalhes_ID` ou primeira aba) e cruza dados extras por `ID` com `tb_Detalhes_ID` (restaurando `Trilha_Etapas_Ciclo` e `Checklist_Pendencia` via `JSON.parse`).
  - Suporta múltiplos aliases legados de cabeçalhos (ex.: `ID`/`Id`/`Codigo`, `Projetos_Frentes`/`Projeto`/`Frente`/`Cadeia_Valor`, `Prazo_Programado_Mes`/`Prazo`/`Mes`, etc.).
  - Se `tb_Configuracoes` estiver ausente ou com alguma lista vazia, completa automaticamente com `configuracoesPadrao`.
  - A carga envia atividades em lotes de até **450 documentos**, atualiza `counters/atividades` com o maior ID numérico importado e persiste `configuracoes/geral`.

---

## Modelo de Dados e Persistência

### Coleções no Cloud Firestore
| Caminho | Finalidade |
| --- | --- |
| `atividades/{id}` | Documentos de Projetos e Pendências (`id`, `tipo`, `projetoId`, `titulo`, classificações, datas, `progresso`, `etapa`, `etapasCiclo[]`, `checklistPendencia[]`, `_updatedAt`, `atualizadoPor`). |
| `configuracoes/geral` | Parâmetros globais (`organizacao`, `ciclo`, `statusList`, `prioridades`, `etapas`, `subetapas`, `listaCadeiaValor`, `cadeiasValor`, `areas`, `equipes`, `anosRoadmap`, `_updatedAt`, `atualizadoPor`). |
| `counters/atividades` | Controle transacional de sequência numérica (`ultimoId`, `atualizadoEm`, `atualizadoPor`). |

### Chaves de Armazenamento Local (`StorageUtils`)
| Escopo | Chave | Uso |
| --- | --- | --- |
| `localStorage` | `brg_configuracoes_cache` | Cache local das configurações |
| `localStorage` | `brg_radar_ordem_personalizada` | Ordem customizada (Drag & Drop) do Radar P0/P1 |
| `localStorage` | `brg_report_cols_master` / `brg_report_cols_etapas` / `brg_report_cols_schema_v` | Colunas selecionadas para exportação Excel filtrada e versão do schema (`v2`) |
| `localStorage` | `brg_tabela_colunas_larguras_v2` | Larguras redimensionadas das colunas da tabela |
| `localStorage` | `brg_roadmap_coluna_largura` | Largura redimensionada da coluna lateral do Roadmap |
| `localStorage` | `brg_visao_executiva_*` | Textos e bullets customizados de Overview, Realizações e Próximos Passos |
| `sessionStorage` | `brg_formulario_rascunho` | Rascunho automático do formulário de Projeto/Pendência contra F5 |

---

## Arquitetura e Estrutura do Projeto

O projeto utiliza arquitetura modular em **Vanilla JS**, sem necessidade de build step obrigatório, organizada por responsabilidades:

```text
├── index.html                                         # Interface principal, modais, estilos e carregamento de scripts
└── js/
    ├── main.js                                        # Bootstrap, atalhos globais (ESC hierárquico e clique fora)
    ├── constants/
    │   ├── config.js                                  # Configurações padrão, nomes de abas, schema e dados mock
    │   └── firebaseConfig.js                          # Inicialização Firebase Auth, Firestore e persistência offline
    ├── utils/
    │   ├── dataUtils.js                               # Normalização, datas Excel/ISO, sanitização e cálculo de progresso
    │   ├── storageUtils.js                            # Catálogo centralizado e acesso seguro a localStorage/sessionStorage
    │   ├── uiUtils.js                                 # Escape HTML/JS, badges, cores, subetapas e helpers de multisseleção
    │   └── eventBus.js                                # Barramento leve de eventos (pub/sub)
    ├── services/
    │   ├── firebaseService.js                         # Auth, onSnapshot, transações atômicas, integridade e writeBatch
    │   ├── excelService.js                            # Leitura, geração (.xlsx 3 abas), mesclagem e relatório de atrasos
    │   └── visaoExecutivaPdfService.js                # Prévia em paisagem, impressão vetorial nativa e download PDF
    └── controllers/
        ├── appController.js                           # Orquestrador central, persistência cloud e renderização sob demanda
        └── components/
            ├── executivoComponent.js                  # KPIs, Radar P0/P1 (Drag & Drop), Pipeline por Status e Funil
            ├── tabelaComponent.js                     # Tabela paginada, filtros, chips, expansão, resize, scroll e exportação
            ├── roadmapComponent.js                    # Timeline multi-ano, agrupamentos, carry-over e expansão de etapas
            ├── atrasosComponent.js                    # Motor de regras de atraso, modal de relatório e exportação Excel
            ├── atualizacaoMassaComponent.js           # Seleção em árvore (atividade/etapas), regras De × Para e lote
            ├── modaisComponent.js                     # Facade de modais + Exclusão e Preview tabular Excel
            ├── atividadeFormComponent.js              # Formulários de Projetos/Pendências, vínculo, etapas, checklist e rascunho
            ├── detalhesModalComponent.js              # Modal de detalhes, vínculos, checklist ao vivo e edição rápida de etapa
            ├── configModalComponent.js                # Modal de configurações globais, pesos e tags dinâmicas
            ├── mesAnoPickerComponent.js               # Popup seletor de Mês/Ano restrito aos anos configurados
            ├── visaoExecutivaComponent.js             # Orquestrador da Visão Executiva, filtros, textos customizados e riscos
            ├── visaoExecutivaSlidesRenderer.js        # Cálculo de PV/EV/SPI/RAG, tela de seleção, Status Report e Slides
            └── visaoExecutivaGanttRenderer.js         # Renderização do Gantt consolidado (Slide 2) e detalhado por etapas (Slide 3)
```

---

## Tecnologias Utilizadas

- **HTML5 & CSS3** com **Tailwind CSS (CDN)**, **Font Awesome 6.5.1** e fontes **Inter** + **JetBrains Mono**
- **JavaScript (ES6+)** modularizado por constantes, utilitários, serviços e componentes
- **Firebase SDK v10.14.1 (Compat)** — Authentication (E-mail/Senha) & Cloud Firestore com persistência offline multi-aba
- **SheetJS (`xlsx` v0.18.5)** para leitura e geração de planilhas Excel `.xlsx`
- **html2pdf.js (`v0.10.1`)** para exportação direta da apresentação executiva em PDF

---

## Como Executar

1. Configure as credenciais do seu projeto Firebase em `js/constants/firebaseConfig.js` e habilite **Authentication (E-mail/Senha)** e **Cloud Firestore**.
2. Sirva o diretório do projeto por um servidor HTTP local (ex.: extensão *Live Server* do VS Code ou `python -m http.server`) ou abra `index.html` em um navegador compatível.
3. Faça login com um usuário cadastrado no Firebase Authentication para sincronizar e operar o painel em tempo real.

---

## Direitos Autorais e Licença

**Todos os direitos reservados © 2026 Andre Amorim.**

Este software, incluindo seu código-fonte, arquitetura, layout e documentação, é de propriedade exclusiva de **Andre Amorim**. É proibida a reprodução, distribuição, modificação ou uso comercial total ou parcial sem autorização prévia e expressa do autor.
