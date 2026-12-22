// js/controllers/components/tabelaComponent.js
class TabelaComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.debounceTimer = null;
    this.atividadesExpandidasTabela = new Set();
    this.statusSelecionados = [];

    // Catálogo de colunas para personalização e exportação Excel
    this.catalogoMaster = [
      { id: 'id', rotulo: 'ID da Demanda', padrao: true },
      { id: 'tipo', rotulo: 'Tipo', padrao: true },
      { id: 'titulo', rotulo: 'Título / Atividade', padrao: true },
      { id: 'macroCadeiaValor', rotulo: 'Cadeia de Valor (Pai)', padrao: false },
      { id: 'cadeiaValor', rotulo: 'Projetos', padrao: true },
      { id: 'area', rotulo: 'Área', padrao: true },
      { id: 'equipe', rotulo: 'Equipe', padrao: true },
      { id: 'responsavel', rotulo: 'Responsável', padrao: true },
      { id: 'liderTechProtheus', rotulo: 'Líder Tech Protheus', padrao: false },
      { id: 'liderTechWebtrade', rotulo: 'Líder Tech Webtrade', padrao: false },
      { id: 'desenvolvedor', rotulo: 'Desenvolvedor', padrao: false },
      { id: 'prioridade', rotulo: 'Prioridade', padrao: true },
      { id: 'status', rotulo: 'Status Geral', padrao: true },
      { id: 'etapa', rotulo: 'Etapa Atual', padrao: true },
      { id: 'progresso', rotulo: 'Progresso (%)', padrao: true },
      { id: 'prazoInicio', rotulo: 'Prazo Início', padrao: false },
      { id: 'prazo', rotulo: 'Prazo Programado', padrao: true },
      { id: 'conclusao', rotulo: 'Conclusão Efetiva', padrao: false },
      { id: 'observacoes', rotulo: 'Observações', padrao: false }
    ];
    this.catalogoEtapas = [
      { id: 'ordem', rotulo: 'Ordem (#)', padrao: true },
      { id: 'fase', rotulo: 'Etapa (Macro)', padrao: true },
      { id: 'subetapa', rotulo: 'Subetapa', padrao: true },
      { id: 'titulo', rotulo: 'Título da Etapa', padrao: true },
      { id: 'prioridade', rotulo: 'Prioridade da Etapa', padrao: false },
      { id: 'responsavel', rotulo: 'Responsável', padrao: true },
      { id: 'dataInicio', rotulo: 'Data Início', padrao: false },
      { id: 'dataProgramada', rotulo: 'Data Programada', padrao: true },
      { id: 'dataReplanejada', rotulo: 'Dt Replanejada', padrao: true },
      { id: 'dataEntrega', rotulo: 'Data de Entrega', padrao: true },
      { id: 'status', rotulo: 'Situação', padrao: true },
      { id: 'obs', rotulo: 'Observações', padrao: true }
    ];
    this.VERSAO_SCHEMA_COLUNAS = 3;
    this.colunasMasterAtivas = this.carregarColunasSalvas(window.STORAGE_KEYS?.COLS_MASTER || 'brg_report_cols_master', this.catalogoMaster);
    this.colunasEtapasAtivas = this.carregarColunasSalvas(window.STORAGE_KEYS?.COLS_ETAPAS || 'brg_report_cols_etapas', this.catalogoEtapas);
    this._migrarColunasNovasSeNecessario();
  }

  get itensPorPagina() { return this.ctrl.itensPorPagina; }
  set itensPorPagina(v) { this.ctrl.itensPorPagina = v; }
  get paginaAtual() { return this.ctrl.paginaAtual; }
  set paginaAtual(v) { this.ctrl.paginaAtual = v; }
  get itensFiltradosAtuais() { return this.ctrl.itensFiltradosAtuais; }
  set itensFiltradosAtuais(v) { this.ctrl.itensFiltradosAtuais = v; }

  carregarColunasSalvas(chaveStorage, catalogo) {
    const arr = window.StorageUtils ? window.StorageUtils.getJson(chaveStorage, null) : null;
    if (Array.isArray(arr) && arr.length > 0) {
      const idsValidos = new Set(catalogo.map(c => c.id));
      const filtradas = arr.filter(id => idsValidos.has(id));
      if (filtradas.length > 0) return filtradas;
    }
    return catalogo.filter(c => c.padrao).map(c => c.id);
  }

  _migrarColunasNovasSeNecessario() {
    if (!window.StorageUtils) return;
    const chaveVersao = window.STORAGE_KEYS?.COLS_SCHEMA_VERSION || 'brg_report_cols_schema_v';
    const versaoSalva = parseInt(window.StorageUtils.getString(chaveVersao, '1') || '1', 10);
    if (versaoSalva >= this.VERSAO_SCHEMA_COLUNAS) return;

    const novasMaster = ['tipo', 'cadeiaValor', 'area', 'etapa'];
    const novasEtapas = ['subetapa', 'dataReplanejada'];
    novasMaster.forEach(id => {
      if (!this.colunasMasterAtivas.includes(id)) this.colunasMasterAtivas.push(id);
    });
    novasEtapas.forEach(id => {
      if (!this.colunasEtapasAtivas.includes(id)) this.colunasEtapasAtivas.push(id);
    });

    this.salvarColunasNoStorage();
    window.StorageUtils.setString(chaveVersao, String(this.VERSAO_SCHEMA_COLUNAS));
  }

  salvarColunasNoStorage() {
    if (!window.StorageUtils) return;
    window.StorageUtils.setJson(window.STORAGE_KEYS.COLS_MASTER, this.colunasMasterAtivas);
    window.StorageUtils.setJson(window.STORAGE_KEYS.COLS_ETAPAS, this.colunasEtapasAtivas);
    const chaveVersao = window.STORAGE_KEYS?.COLS_SCHEMA_VERSION || 'brg_report_cols_schema_v';
    window.StorageUtils.setString(chaveVersao, String(this.VERSAO_SCHEMA_COLUNAS));
  }

  // ================= MODAL DE FILTROS =================
  abrirModalFiltros() {
    this.popularDropdownStatus();
    document.getElementById('modalFiltrosTabela')?.classList.remove('hidden');
  }

  fecharModalFiltros() {
    document.getElementById('modalFiltrosTabela')?.classList.add('hidden');
  }

  aplicarModalFiltros() {
    this.aplicarFiltros(true);
    this.fecharModalFiltros();
  }

  removerFiltroIndividual(tipo, valor = '') {
    if (tipo === 'macroCadeia') this.ctrl._setValue('filtroMacroCadeiaValor', '');
    else if (tipo === 'cadeia') this.ctrl._setValue('filtroCadeiaValor', '');
    else if (tipo === 'area') this.ctrl._setValue('filtroArea', '');
    else if (tipo === 'equipe') this.ctrl._setValue('filtroEquipe', '');
    else if (tipo === 'prioridade') this.ctrl._setValue('filtroPrioridade', '');
    else if (tipo === 'datas') {
      this.ctrl._setValue('filtroDataInicioTabela', '');
      this.ctrl._setValue('filtroDataFimTabela', '');
    } else if (tipo === 'atraso') {
      this.ctrl.filtroApenasForaDoPrazo = false;
    } else if (tipo === 'status') {
      if (valor) {
        this.statusSelecionados = this.statusSelecionados.filter(s => s !== valor);
      } else {
        this.statusSelecionados = [];
      }
      this.sincronizarCheckboxesStatus();
    } else if (tipo === 'tipoRegistro') {
      const chkProj = document.getElementById('chkFiltroTipoProjeto');
      const chkPend = document.getElementById('chkFiltroTipoPendencia');
      if (chkProj) chkProj.checked = true;
      if (chkPend) chkPend.checked = true;
    }

    this.aplicarFiltros(true);
  }

  renderizarChipsFiltrosAtivos(filtros) {
    const barra = document.getElementById('barraChipsFiltrosAtivos');
    const container = document.getElementById('containerChipsFiltrosAtivos');
    const badgeQtd = document.getElementById('badgeQtdFiltrosTabela');
    const btnFiltros = document.getElementById('btnAbrirModalFiltros');

    const chips = [];

    if (filtros.apenasForaDoPrazo) {
      chips.push({ tipo: 'atraso', rotulo: 'Situação', valor: 'Fora do Prazo', destaque: 'rose' });
    }
    if (filtros.tipoFiltroLabel) {
      chips.push({ tipo: 'tipoRegistro', rotulo: 'Exibindo', valor: filtros.tipoFiltroLabel });
    }
    if (filtros.macroCadeia) {
      chips.push({ tipo: 'macroCadeia', rotulo: 'Cadeia', valor: filtros.macroCadeia });
    }
    if (filtros.cadeia) {
      chips.push({ tipo: 'cadeia', rotulo: 'Projeto', valor: filtros.cadeia });
    }
    if (filtros.area) {
      chips.push({ tipo: 'area', rotulo: 'Área', valor: filtros.area });
    }
    if (filtros.equipe) {
      chips.push({ tipo: 'equipe', rotulo: 'Equipe', valor: filtros.equipe });
    }
    if (filtros.prioridade) {
      const labelPrio = filtros.prioridade === 'P0_P1' ? 'P0 e P1 (Críticas)' : filtros.prioridade;
      chips.push({ tipo: 'prioridade', rotulo: 'Prioridade', valor: labelPrio });
    }
    if (filtros.statusSelecionados.length > 0) {
      if (filtros.statusSelecionados.includes('NENHUM')) {
        chips.push({ tipo: 'status', rotulo: 'Status', valor: 'Nenhum' });
      } else {
        filtros.statusSelecionados.forEach(st => {
          chips.push({ tipo: 'status', rotulo: 'Status', valor: st, valorRaw: st });
        });
      }
    }
    if (filtros.dtInicioStr || filtros.dtFimStr) {
      const iniBr = filtros.dtInicioStr ? this.ctrl.formatarDataBR(filtros.dtInicioStr) : '';
      const fimBr = filtros.dtFimStr ? this.ctrl.formatarDataBR(filtros.dtFimStr) : '';
      let textoPeriodo = '';
      if (iniBr && fimBr) textoPeriodo = `${iniBr} até ${fimBr}`;
      else if (iniBr) textoPeriodo = `A partir de ${iniBr}`;
      else textoPeriodo = `Até ${fimBr}`;
      chips.push({ tipo: 'datas', rotulo: 'Período', valor: textoPeriodo });
    }

    const qtdAtivos = chips.length;

    if (badgeQtd) {
      badgeQtd.innerText = String(qtdAtivos);
      badgeQtd.classList.toggle('hidden', qtdAtivos === 0);
    }

    if (btnFiltros) {
      btnFiltros.classList.toggle('border-emerald-400', qtdAtivos > 0);
      btnFiltros.classList.toggle('bg-emerald-50/70', qtdAtivos > 0);
      btnFiltros.classList.toggle('text-emerald-800', qtdAtivos > 0);
      btnFiltros.classList.toggle('border-slate-200', qtdAtivos === 0);
      btnFiltros.classList.toggle('bg-white', qtdAtivos === 0);
      btnFiltros.classList.toggle('text-slate-700', qtdAtivos === 0);
    }

    if (barra && container) {
      if (qtdAtivos === 0) {
        barra.classList.add('hidden');
        barra.classList.remove('flex');
        container.innerHTML = '';
      } else {
        barra.classList.remove('hidden');
        barra.classList.add('flex');
        container.innerHTML = chips.map(ch => {
          const isRose = ch.destaque === 'rose';
          const classesChip = isRose
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-white border-slate-200 text-slate-700';
          const argVal = ch.valorRaw ? `, '${this.ctrl.escapeAttrJs(ch.valorRaw)}'` : '';
          return `
            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] shadow-2xs ${classesChip}">
              <span class="text-slate-400 font-medium">${this.ctrl.escapeHtml(ch.rotulo)}:</span>
              <strong class="font-semibold">${this.ctrl.escapeHtml(ch.valor)}</strong>
              <button 
                type="button" 
                onclick="app.tabelaComponent.removerFiltroIndividual('${ch.tipo}'${argVal})" 
                class="text-slate-400 hover:text-rose-600 transition ml-0.5 cursor-pointer"
                title="Remover filtro ${this.ctrl.escapeAttrJs(ch.rotulo)}"
              >
                <i class="fa-solid fa-xmark text-[10px]"></i>
              </button>
            </span>
          `;
        }).join('');
      }
    }
  }

  // ================= CONFIGURAÇÃO DE COLUNAS =================
  abrirModalConfigColunas() {
    const modal = document.getElementById('modalColunasReport');
    if (!modal) return;
    const gradeMaster = document.getElementById('gradeCheckboxesColunasMaster');
    const gradeEtapas = document.getElementById('gradeCheckboxesColunasEtapas');
    if (gradeMaster) {
      gradeMaster.innerHTML = this.catalogoMaster.map(col => `
        <label class="flex items-center gap-2 p-2 rounded-lg border border-slate-200/80 hover:bg-slate-50 cursor-pointer select-none transition">
          <input
            type="checkbox"
            data-grupo="master"
            value="${col.id}"
            ${this.colunasMasterAtivas.includes(col.id) ? 'checked' : ''}
            class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
          >
          <span class="text-slate-800 font-medium">${this.ctrl.escapeHtml(col.rotulo)}</span>
        </label>
      `).join('');
    }
    if (gradeEtapas) {
      gradeEtapas.innerHTML = this.catalogoEtapas.map(col => `
        <label class="flex items-center gap-2 p-2 rounded-lg border border-slate-200/80 hover:bg-slate-50 cursor-pointer select-none transition">
          <input
            type="checkbox"
            data-grupo="etapas"
            value="${col.id}"
            ${this.colunasEtapasAtivas.includes(col.id) ? 'checked' : ''}
            class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
          >
          <span class="text-slate-800 font-medium">${this.ctrl.escapeHtml(col.rotulo)}</span>
        </label>
      `).join('');
    }
    modal.classList.remove('hidden');
  }

  fecharModalConfigColunas() {
    document.getElementById('modalColunasReport')?.classList.add('hidden');
  }

  marcarTodasColunas(grupo, marcar) {
    const checks = document.querySelectorAll(`#modalColunasReport input[data-grupo="${grupo}"]`);
    checks.forEach(chk => { chk.checked = marcar; });
  }

  restaurarColunasPadrao() {
    this.colunasMasterAtivas = this.catalogoMaster.filter(c => c.padrao).map(c => c.id);
    this.colunasEtapasAtivas = this.catalogoEtapas.filter(c => c.padrao).map(c => c.id);
    this.salvarColunasNoStorage();
    this.abrirModalConfigColunas();
    this.ctrl.exibirToast('Padrão de colunas restaurado.', 'info');
  }

  salvarConfigColunas() {
    const checksMaster = document.querySelectorAll('#modalColunasReport input[data-grupo="master"]:checked');
    const checksEtapas = document.querySelectorAll('#modalColunasReport input[data-grupo="etapas"]:checked');
    const selecionadasMaster = Array.from(checksMaster).map(chk => chk.value);
    const selecionadasEtapas = Array.from(checksEtapas).map(chk => chk.value);
    if (selecionadasMaster.length === 0) {
      this.ctrl.exibirToast('Selecione pelo menos uma coluna para a linha da atividade.', 'erro');
      return;
    }
    this.colunasMasterAtivas = selecionadasMaster;
    this.colunasEtapasAtivas = selecionadasEtapas;
    this.salvarColunasNoStorage();
    this.fecharModalConfigColunas();
    this.ctrl.exibirToast('Configuração de colunas para exportação salva!', 'sucesso');
  }

  // ================= STATUS MULTISSELEÇÃO =================
  obterEstiloDotStatus(status) {
    if (window.UiUtils) return window.UiUtils.obterEstiloDotStatus(status, s => this.ctrl.normalizarStatus(s));
    return { texto: 'text-indigo-700', dot: 'bg-indigo-500' };
  }

  obterListaStatusConfigurados() {
    if (this.ctrl.configuracoes && Array.isArray(this.ctrl.configuracoes.statusList) && this.ctrl.configuracoes.statusList.length > 0) {
      return this.ctrl.configuracoes.statusList;
    }
    return ['Não iniciado', 'Em Andamento', 'Em Revisão', 'Bloqueado', 'Concluído'];
  }

  popularDropdownStatus() {
    const container = document.getElementById('listaCheckboxesStatusTabela');
    if (!container) return;
    const lista = this.obterListaStatusConfigurados();
    if (this.statusSelecionados.length > 0 && !this.statusSelecionados.includes('NENHUM')) {
      this.statusSelecionados = this.statusSelecionados.filter(s => lista.includes(s));
    }
    container.innerHTML = lista.map(st => {
      const estilo = this.obterEstiloDotStatus(st);
      const isChecado = this.statusSelecionados.length === 0 || this.statusSelecionados.includes(st);
      return `
        <label class="flex items-center justify-between p-1.5 bg-white border border-slate-200/70 hover:bg-slate-50 rounded-lg cursor-pointer transition select-none">
          <span class="flex items-center gap-2 text-slate-800 font-medium truncate">
            <input
              type="checkbox"
              value="${this.ctrl.escapeAttrJs(st)}"
              ${isChecado ? 'checked' : ''}
              onchange="app.aoAlternarStatusTabela('${this.ctrl.escapeAttrJs(st)}', this.checked)"
              class="chk-status-tabela rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
            >
            <span class="font-semibold ${estilo.texto} text-[11px] truncate">${this.ctrl.escapeHtml(st)}</span>
          </span>
          <span class="w-2 h-2 rounded-full ${estilo.dot} shrink-0 ml-1"></span>
        </label>
      `;
    }).join('');
    this.atualizarRotuloStatus();
  }

  toggleStatusDropdown(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('dropdownStatusTabela');
    if (!dropdown) return;
    if (dropdown.classList.contains('hidden')) {
      this.popularDropdownStatus();
    }
    dropdown.classList.toggle('hidden');
  }

  fecharStatusDropdown() {
    document.getElementById('dropdownStatusTabela')?.classList.add('hidden');
  }

  sincronizarCheckboxesStatus() {
    const checkboxes = document.querySelectorAll('.chk-status-tabela');
    checkboxes.forEach(chk => {
      if (this.statusSelecionados.length === 0) {
        chk.checked = true;
      } else if (this.statusSelecionados.includes('NENHUM')) {
        chk.checked = false;
      } else {
        chk.checked = this.statusSelecionados.includes(chk.value);
      }
    });
    this.atualizarRotuloStatus();
  }

  aoAlternarStatus(statusNome, checado) {
    const todos = this.obterListaStatusConfigurados();
    this.statusSelecionados = window.UiUtils
      ? window.UiUtils.alternarItemMultiselecao(this.statusSelecionados, todos, statusNome, checado, 'NENHUM')
      : this.statusSelecionados;
    this.ctrl._setValue('filtroStatus', '');
    this.atualizarRotuloStatus();
    this.aplicarFiltros(true);
  }

  selecionarTodosStatus(todos) {
    this.statusSelecionados = todos ? [] : ['NENHUM'];
    this.ctrl._setValue('filtroStatus', '');
    this.sincronizarCheckboxesStatus();
    this.aplicarFiltros(true);
  }

  atualizarRotuloStatus() {
    const lbl = document.getElementById('lblStatusTabelaSelecionado');
    const badgeQtd = document.getElementById('lblQtdStatusTabela');
    const btn = document.getElementById('btnToggleStatusTabelaDropdown');
    const todos = this.obterListaStatusConfigurados();
    const { texto, qtdTexto, tooltip } = window.UiUtils
      ? window.UiUtils.formatarRotuloMultiselecao(this.statusSelecionados, todos, {
          sentinelaVazio: 'NENHUM',
          rotuloTodos: 'Todos',
          rotuloNenhum: 'Nenhum',
          sufixoAtivos: 'ativos',
          sufixoSelecionado: 'selecionado',
          sufixoSelecionados: 'selecionados'
        })
      : { texto: 'Todos', qtdTexto: `Todos ativos (${todos.length})`, tooltip: 'Todos' };
    if (lbl) lbl.innerText = texto;
    if (badgeQtd) badgeQtd.innerText = qtdTexto;
    if (btn) btn.title = `Status: ${tooltip}`;
  }

  // ================= LIMPEZA DE DATAS =================
  limparFiltroDatas() {
    this.ctrl._setValue('filtroDataInicioTabela', '');
    this.ctrl._setValue('filtroDataFimTabela', '');
    this.aplicarFiltros(true);
  }

  // ================= EXPORTAÇÃO EXCEL FILTRADA =================
  exportarExcel() {
    if (!this.itensFiltradosAtuais || this.itensFiltradosAtuais.length === 0) {
      this.ctrl.exibirToast('Não há atividades filtradas para exportar.', 'info');
      return;
    }
    this.ctrl.excelService.verificarSheetJsDisponivel();
    const colsMaster = this.catalogoMaster.filter(c => this.colunasMasterAtivas.includes(c.id));
    const colsEtapas = this.catalogoEtapas.filter(c => this.colunasEtapasAtivas.includes(c.id));
    const linhasPlanilha = [];

    this.itensFiltradosAtuais.forEach(item => {
      const mapearColunaMaster = (col) => {
        let val = item[col.id];
        if (col.id === 'tipo') val = val || 'Projeto';
        if (col.id === 'prioridade') val = String(val || '').split(' ')[0];
        if (col.id === 'status') val = this.ctrl.normalizarStatus(val);
        if (col.id === 'etapa') val = item.tipo === 'Pendência' ? '' : (item.etapa || '');
        return val !== undefined && val !== null ? val : '';
      };

      if (colsEtapas.length === 0 || item.tipo === 'Pendência') {
        const linhaObj = {};
        colsMaster.forEach(col => { linhaObj[col.rotulo] = mapearColunaMaster(col); });
        if (colsEtapas.length > 0) {
          colsEtapas.forEach(col => { linhaObj[`[Etapa] ${col.rotulo}`] = ''; });
        }
        linhasPlanilha.push(linhaObj);
        return;
      }

      const etapas = (item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0)
        ? item.etapasCiclo
        : [{ nome: item.etapa || '', subetapa: '', titulo: '', prioridade: '', responsavel: item.responsavel || '', dataInicio: item.etapaDataInicio || '', dataProgramada: item.etapaInicio, dataReplanejada: item.etapaReplanejada || '', dataEntrega: item.etapaFim, obs: item.etapaObs }];

      etapas.forEach((etapa, idx) => {
        const linhaObj = {};
        colsMaster.forEach(col => { linhaObj[col.rotulo] = mapearColunaMaster(col); });
        const etConcluida = Boolean(etapa.concluida || (etapa.dataEntrega && String(etapa.dataEntrega).trim() !== ''));
        const etReplanejada = Boolean(etapa.dataReplanejada && String(etapa.dataReplanejada).trim() !== '');
        colsEtapas.forEach(col => {
          let valEtapa = '';
          if (col.id === 'ordem') valEtapa = idx + 1;
          else if (col.id === 'fase') valEtapa = etapa.nome || '';
          else if (col.id === 'subetapa') valEtapa = etapa.subetapa || '';
          else if (col.id === 'titulo') valEtapa = etapa.titulo || '';
          else if (col.id === 'prioridade') valEtapa = etapa.prioridade || '';
          else if (col.id === 'responsavel') valEtapa = etapa.responsavel || '';
          else if (col.id === 'dataInicio') valEtapa = etapa.dataInicio || '';
          else if (col.id === 'dataProgramada') valEtapa = etapa.dataProgramada || '';
          else if (col.id === 'dataReplanejada') valEtapa = etapa.dataReplanejada || '';
          else if (col.id === 'dataEntrega') valEtapa = etapa.dataEntrega || '';
          else if (col.id === 'status') valEtapa = etConcluida ? 'Concluída' : (etReplanejada ? 'Replanejada (Atraso)' : 'Pendente');
          else if (col.id === 'obs') valEtapa = etapa.obs || '';

          linhaObj[`[Etapa] ${col.rotulo}`] = valEtapa;
        });
        linhasPlanilha.push(linhaObj);
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(linhasPlanilha);
    if (linhasPlanilha.length > 0) {
      const chaves = Object.keys(linhasPlanilha[0]);
      worksheet['!cols'] = chaves.map(k => ({ wch: k.includes('Título') || k.includes('Observa') ? 36 : (k.includes('ID') || k.includes('Ordem') ? 12 : 20) }));
    }
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Atividades_Filtradas');
    const dataHoje = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Atividades_BRG_${dataHoje}.xlsx`);
    this.ctrl.exibirToast('Relatório Excel exportado respeitando filtros e colunas!', 'sucesso');
  }

  // ================= EXPANSÃO SANFONADA DAS ETAPAS =================
  toggleExpandirLinhaTabela(id, event) {
    if (event) event.stopPropagation();
    const idStr = String(id).trim();
    if (this.atividadesExpandidasTabela.has(idStr)) {
      this.atividadesExpandidasTabela.delete(idStr);
    } else {
      this.atividadesExpandidasTabela.add(idStr);
    }
    this.atualizarTabelaPaginada();
  }

  // ================= REDIMENSIONAMENTO DE COLUNAS =================
  configurarRedimensionamentoTabela() {
    const tbody = document.getElementById('corpoTabela');
    if (!tbody) return;
    const table = tbody.closest('table');
    if (!table) return;
    const ths = table.querySelectorAll('thead th.resizable');
    if (!ths || ths.length === 0) return;
    ths.forEach((th) => {
      let resizer = th.querySelector('.resizer, .col-resizer, .resize-handle, [data-resize]');
      if (!resizer) {
        resizer = document.createElement('div');
        resizer.className = 'resizer';
        th.appendChild(resizer);
      }
      if (resizer.dataset.resizerBound) return;
      resizer.dataset.resizerBound = 'true';
      resizer.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.pageX;
        const startWidth = th.offsetWidth;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        resizer.classList.add('resizing');
        const onMouseMove = (moveEvent) => {
          const diffX = moveEvent.pageX - startX;
          const newWidth = Math.max(45, startWidth + diffX);
          th.style.width = `${newWidth}px`;
          th.style.minWidth = `${newWidth}px`;
        };
        const onMouseUp = () => {
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          resizer.classList.remove('resizing');
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          this.salvarLargurasColunasTabela();
        };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
    });
    this.restaurarLargurasColunasTabela();
    this.configurarScrollEncadeadoTabela();
  }

  configurarScrollEncadeadoTabela() {
    const wrapper = document.getElementById('containerTabelaWrapper');
    const secao = document.querySelector('#visaoDetalheAtividades > section');
    if (!wrapper || !secao || wrapper.dataset.wheelBound) return;
    wrapper.dataset.wheelBound = 'true';

    wrapper.addEventListener('wheel', (e) => {
      if (!document.body.classList.contains('modo-tabela-fixa')) return;
      if (window.innerWidth < 640 || window.innerHeight < 540) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

      const deltaY = e.deltaMode === 1
        ? e.deltaY * 32
        : (e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY);

      const margemTopo = 8;
      const topoSecao = secao.getBoundingClientRect().top;
      const maxScrollPagina = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

      if (deltaY > 0 && topoSecao > margemTopo + 1 && window.scrollY < maxScrollPagina - 1) {
        e.preventDefault();
        const faltaParaTravar = Math.max(0, topoSecao - margemTopo);
        const avancarPagina = Math.min(deltaY, faltaParaTravar);
        window.scrollBy(0, avancarPagina);
        const restante = deltaY - avancarPagina;
        if (restante > 0) {
          wrapper.scrollTop += restante;
        }
      } else if (deltaY < 0 && wrapper.scrollTop <= 0 && window.scrollY > 0) {
        e.preventDefault();
        window.scrollBy(0, deltaY);
      }
    }, { passive: false });
  }

  salvarLargurasColunasTabela() {
    const tbody = document.getElementById('corpoTabela');
    const table = tbody?.closest('table');
    if (!table) return;
    const ths = table.querySelectorAll('thead th');
    const larguras = Array.from(ths).map(th => th.style.width || `${th.offsetWidth}px`);
    window.StorageUtils?.setJson(window.STORAGE_KEYS.TABELA_LARGURAS, larguras);
  }

  restaurarLargurasColunasTabela() {
    const larguras = window.StorageUtils?.getJson(window.STORAGE_KEYS.TABELA_LARGURAS, null);
    if (!Array.isArray(larguras)) return;
    const tbody = document.getElementById('corpoTabela');
    const table = tbody?.closest('table');
    if (!table) return;
    const ths = table.querySelectorAll('thead th');
    if (larguras.length === ths.length) {
      ths.forEach((th, idx) => {
        if (larguras[idx]) {
          th.style.width = larguras[idx];
          th.style.minWidth = larguras[idx];
        }
      });
    }
  }

  // ================= FILTROS E BUSCA =================
  aplicarFiltrosComDebounce() {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.aplicarFiltros(true), 180);
  }

  limparFiltros(chamarAplicar = true) {
    this.ctrl.filtroApenasForaDoPrazo = false;
    this.ctrl._setValue('filtroBusca', '');
    this.ctrl._setValue('filtroMacroCadeiaValor', '');
    this.ctrl._setValue('filtroCadeiaValor', '');
    this.ctrl._setValue('filtroArea', '');
    this.ctrl._setValue('filtroEquipe', '');
    this.ctrl._setValue('filtroPrioridade', '');
    this.ctrl._setValue('filtroStatus', '');
    this.ctrl._setValue('filtroDataInicioTabela', '');
    this.ctrl._setValue('filtroDataFimTabela', '');
    this.statusSelecionados = [];
    this.sincronizarCheckboxesStatus();

    const chkProj = document.getElementById('chkFiltroTipoProjeto');
    const chkPend = document.getElementById('chkFiltroTipoPendencia');
    if (chkProj) chkProj.checked = true;
    if (chkPend) chkPend.checked = true;

    if (chamarAplicar) this.aplicarFiltros(true);
  }

  aplicarFiltros(resetarPagina = false) {
    if (resetarPagina) this.paginaAtual = 1;
    const termo = (document.getElementById('filtroBusca')?.value || '').toLowerCase().trim();
    const macroCadeia = (document.getElementById('filtroMacroCadeiaValor')?.value || '').trim();
    const cadeia = (document.getElementById('filtroCadeiaValor')?.value || '').trim();
    const area = (document.getElementById('filtroArea')?.value || '').trim();
    const equipe = (document.getElementById('filtroEquipe')?.value || '').trim();
    const prioridade = (document.getElementById('filtroPrioridade')?.value || '').trim();
    const dtInicioFiltroStr = (document.getElementById('filtroDataInicioTabela')?.value || '').trim();
    const dtFimFiltroStr = (document.getElementById('filtroDataFimTabela')?.value || '').trim();

    const btnLimparDatas = document.getElementById('btnLimparDatasTabela');
    if (btnLimparDatas) {
      btnLimparDatas.classList.toggle('hidden', !dtInicioFiltroStr && !dtFimFiltroStr);
    }

    const dFiltroInicio = dtInicioFiltroStr ? new Date(`${dtInicioFiltroStr}T00:00:00`) : null;
    const dFiltroFim = dtFimFiltroStr ? new Date(`${dtFimFiltroStr}T23:59:59`) : null;

    const exibirProjetos = document.getElementById('chkFiltroTipoProjeto')?.checked ?? true;
    const exibirPendencias = document.getElementById('chkFiltroTipoPendencia')?.checked ?? true;
    let tipoFiltroLabel = '';
    if (exibirProjetos && !exibirPendencias) tipoFiltroLabel = 'Apenas Projetos';
    else if (!exibirProjetos && exibirPendencias) tipoFiltroLabel = 'Apenas Pendências';
    else if (!exibirProjetos && !exibirPendencias) tipoFiltroLabel = 'Nenhum tipo';

    // Retrocompatibilidade: se o Painel Executivo definiu um status único no input hidden #filtroStatus
    const statusHidden = (document.getElementById('filtroStatus')?.value || '').trim();
    if (statusHidden) {
      this.statusSelecionados = [statusHidden];
      this.ctrl._setValue('filtroStatus', '');
      this.sincronizarCheckboxesStatus();
    }

    this.renderizarChipsFiltrosAtivos({
      tipoFiltroLabel,
      macroCadeia: (macroCadeia && !macroCadeia.toLowerCase().includes('todas')) ? macroCadeia : '',
      cadeia: (cadeia && !cadeia.toLowerCase().includes('todos')) ? cadeia : '',
      area: (area && !area.toLowerCase().includes('todas')) ? area : '',
      equipe: (equipe && !equipe.toLowerCase().includes('todas')) ? equipe : '',
      prioridade: (prioridade && !prioridade.toLowerCase().includes('todas')) ? prioridade : '',
      statusSelecionados: this.statusSelecionados,
      dtInicioStr: dtInicioFiltroStr,
      dtFimStr: dtFimFiltroStr,
      apenasForaDoPrazo: Boolean(this.ctrl.filtroApenasForaDoPrazo)
    });

    const extrairData = (valor, fallbackFimMes = false) => {
      if (!valor) return null;
      const s = String(valor).trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const [ano, mes, dia] = s.slice(0, 10).split('-').map(Number);
        return new Date(ano, mes - 1, dia, fallbackFimMes ? 23 : 0, fallbackFimMes ? 59 : 0, fallbackFimMes ? 59 : 0);
      }
      if (/^\d{4}-\d{1,2}$/.test(s)) {
        const [ano, mes] = s.split('-').map(Number);
        const dia = fallbackFimMes ? new Date(ano, mes, 0).getDate() : 1;
        return new Date(ano, mes - 1, dia, fallbackFimMes ? 23 : 0, fallbackFimMes ? 59 : 0, fallbackFimMes ? 59 : 0);
      }
      const d = this.ctrl.parseData ? this.ctrl.parseData(s) : null;
      return (d && !isNaN(d.getTime())) ? d : null;
    };

    const banco = this.ctrl.bancoDados || [];
    this.itensFiltradosAtuais = banco.filter(item => {
      const isPendencia = item.tipo === 'Pendência';
      if (isPendencia && !exibirPendencias) return false;
      if (!isPendencia && !exibirProjetos) return false;

      if (this.ctrl.filtroApenasForaDoPrazo && !this.ctrl.verificarAtividadeForaDoPrazo(item)) {
        return false;
      }
      if (termo) {
        const idStr = String(item.id || '').toLowerCase();
        const tipoStr = String(item.tipo || 'Projeto').toLowerCase();
        const tituloStr = String(item.titulo || '').toLowerCase();
        const respStr = String(item.responsavel || '').toLowerCase();
        const devStr = String(item.desenvolvedor || '').toLowerCase();
        const frenteStr = String(item.cadeiaValor || '').toLowerCase();
        const areaStr = String(item.area || '').toLowerCase();
        const equipeStr = String(item.equipe || '').toLowerCase();
        const obsStr = String(item.observacoes || '').toLowerCase();
        const bateuBusca = idStr.includes(termo) ||
          tipoStr.includes(termo) ||
          tituloStr.includes(termo) ||
          respStr.includes(termo) ||
          devStr.includes(termo) ||
          frenteStr.includes(termo) ||
          areaStr.includes(termo) ||
          equipeStr.includes(termo) ||
          obsStr.includes(termo);
        if (!bateuBusca) return false;
      }
      if (macroCadeia && !macroCadeia.toLowerCase().includes('todas')) {
        const itemMacro = String(item.macroCadeiaValor || '').trim().toLowerCase();
        if (itemMacro !== macroCadeia.toLowerCase()) return false;
      }
      if (cadeia && !cadeia.toLowerCase().includes('todos')) {
        const itemCadeia = String(item.cadeiaValor || '').trim().toLowerCase();
        if (itemCadeia !== cadeia.toLowerCase()) return false;
      }
      if (area && !area.toLowerCase().includes('todas')) {
        const itemArea = String(item.area || '').trim().toLowerCase();
        if (itemArea !== area.toLowerCase()) return false;
      }
      if (equipe && !equipe.toLowerCase().includes('todas')) {
        const itemEq = String(item.equipe || '').trim().toLowerCase();
        if (itemEq !== equipe.toLowerCase()) return false;
      }
      if (prioridade && !prioridade.toLowerCase().includes('todas')) {
        const itemPrio = String(item.prioridade || '').trim();
        if (prioridade === 'P0_P1') {
          if (!itemPrio.includes('P0') && !itemPrio.includes('P1')) return false;
        } else {
          const codigoPrio = prioridade.split(' ')[0];
          if (!itemPrio.includes(codigoPrio) && itemPrio.toLowerCase() !== prioridade.toLowerCase()) {
            return false;
          }
        }
      }
      if (this.statusSelecionados.length > 0) {
        if (this.statusSelecionados.includes('NENHUM')) return false;
        const stItemNorm = this.ctrl.normalizarStatus(item.status);
        const selecionadosNorm = this.statusSelecionados.map(s => this.ctrl.normalizarStatus(s));
        if (!selecionadosNorm.includes(stItemNorm)) return false;
      }
      if (dFiltroInicio || dFiltroFim) {
        const dIni = extrairData(item.prazoInicio, false) || extrairData(item.prazo, false) || extrairData(item.conclusao, false);
        const dFim = extrairData(item.prazo, true) || extrairData(item.conclusao, true) || dIni;
        if (!dIni && !dFim) return false;

        const inicioAtividade = dIni <= dFim ? dIni : dFim;
        const fimAtividade = dFim >= dIni ? dFim : dIni;

        // Sobreposição de intervalos: atividade em andamento dentro da range selecionada
        if (dFiltroInicio && fimAtividade < dFiltroInicio) return false;
        if (dFiltroFim && inicioAtividade > dFiltroFim) return false;
      }
      return true;
    });

    this.atualizarTabelaPaginada();
    this.ctrl.calcularKpis();
    this.ctrl.atualizarPainelExecutivo();
  }

  // ================= PAGINAÇÃO =================
  mudarItensPorPagina(novoValor) {
    this.itensPorPagina = novoValor === 'todos' ? 'todos' : (parseInt(novoValor, 10) || 10);
    this.paginaAtual = 1;
    this.atualizarTabelaPaginada();
  }

  mudarPagina(novaPagina) {
    const total = this.itensFiltradosAtuais.length;
    const totalPaginas = this.itensPorPagina === 'todos' ? 1 : Math.ceil(total / this.itensPorPagina);
    if (novaPagina < 1 || novaPagina > totalPaginas) return;
    this.paginaAtual = novaPagina;
    this.atualizarTabelaPaginada();
  }

  atualizarTabelaPaginada() {
    const total = this.itensFiltradosAtuais.length;
    const totalPaginas = this.itensPorPagina === 'todos' ? 1 : Math.max(1, Math.ceil(total / this.itensPorPagina));
    if (this.paginaAtual > totalPaginas) this.paginaAtual = totalPaginas;
    let itensParaExibir = [];
    let inicioIndex = 0;
    let fimIndex = total;
    if (this.itensPorPagina === 'todos' || total === 0) {
      itensParaExibir = this.itensFiltradosAtuais;
      inicioIndex = total === 0 ? 0 : 1;
      fimIndex = total;
    } else {
      const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
      const fim = Math.min(inicio + this.itensPorPagina, total);
      itensParaExibir = this.itensFiltradosAtuais.slice(inicio, fim);
      inicioIndex = inicio + 1;
      fimIndex = fim;
    }
    this.renderizarTabela(itensParaExibir);
    this.renderizarControlesPaginacao(inicioIndex, fimIndex, total, totalPaginas);
  }

  renderizarControlesPaginacao(inicio, fim, total, totalPaginas) {
    const lblContador = document.getElementById('contadorExibidos');
    if (lblContador) {
      const totalBanco = this.ctrl.bancoDados ? this.ctrl.bancoDados.length : total;
      lblContador.innerText = total === 0
        ? 'Exibindo 0 de 0 atividades'
        : `Exibindo ${inicio} a ${fim} de ${total} atividades (${totalBanco} no total)`;
    }
    const containerBotoes = document.getElementById('containerPaginacaoBotoes');
    if (!containerBotoes) return;
    if (this.itensPorPagina === 'todos' || totalPaginas <= 1) {
      containerBotoes.innerHTML = `<span class="text-[11px] text-slate-400 font-medium px-2 py-1">Página única</span>`;
      return;
    }
    let htmlBotoes = `
      <button
        type="button"
        onclick="app.mudarPagina(${this.paginaAtual - 1})"
        ${this.paginaAtual <= 1 ? 'disabled' : ''}
        class="px-2 py-1 rounded-lg border border-slate-200 text-xs font-medium ${this.paginaAtual <= 1 ? 'text-slate-300 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:bg-slate-100 active:scale-95 transition bg-white shadow-2xs'}"
      >
        <i class="fa-solid fa-chevron-left text-[10px]"></i>
      </button>
    `;
    for (let i = 1; i <= totalPaginas; i++) {
      const ativa = i === this.paginaAtual;
      htmlBotoes += `
        <button
          type="button"
          onclick="app.mudarPagina(${i})"
          class="min-w-[28px] h-7 px-2 text-xs font-mono font-semibold rounded-lg transition active:scale-95 ${ativa ? 'bg-slate-900 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'}"
        >
          ${i}
        </button>
      `;
    }
    htmlBotoes += `
      <button
        type="button"
        onclick="app.mudarPagina(${this.paginaAtual + 1})"
        ${this.paginaAtual >= totalPaginas ? 'disabled' : ''}
        class="px-2 py-1 rounded-lg border border-slate-200 text-xs font-medium ${this.paginaAtual >= totalPaginas ? 'text-slate-300 cursor-not-allowed bg-slate-50' : 'text-slate-600 hover:bg-slate-100 active:scale-95 transition bg-white shadow-2xs'}"
      >
        <i class="fa-solid fa-chevron-right text-[10px]"></i>
      </button>
    `;
    containerBotoes.innerHTML = htmlBotoes;
  }

  // ================= RENDERIZAÇÃO DAS LINHAS =================
  renderizarTabela(itens) {
    const tbody = document.getElementById('corpoTabela');
    const emptyState = document.getElementById('tabelaVazia');
    if (!tbody) return;
    if (itens.length === 0) {
      tbody.innerHTML = '';
      emptyState?.classList.remove('hidden');
      return;
    }
    emptyState?.classList.add('hidden');

    let htmlLinhas = '';

    itens.forEach(item => {
      const idStr = String(item.id).trim();
      const isExpandido = this.atividadesExpandidasTabela.has(idStr);
      const isPendencia = item.tipo === 'Pendência';
      const pendenciasVinculadasCount = !isPendencia
        ? (this.ctrl.bancoDados || []).filter(x => x.tipo === 'Pendência' && String(x.projetoId || '').trim() === idStr).length
        : 0;
      const projVinculadoId = isPendencia ? String(item.projetoId || '').trim() : '';

      const etapas = (item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0)
        ? item.etapasCiclo
        : [];
      const temEtapas = etapas.length > 0;

      const prioridadeBadge = this.ctrl.gerarBadgePrioridade(item.prioridade);
      const statusBadge = this.ctrl.gerarBadgeStatus(item.status);
      const inicioFormatado = item.prazoInicio ? this.ctrl.formatarMesAno(item.prazoInicio) : '<span class="text-slate-300 font-normal">--</span>';
      const prazoFormatado = item.prazo ? this.ctrl.formatarMesAno(item.prazo) : '<span class="text-slate-300 font-normal">--</span>';
      const conclusaoFormatada = item.conclusao ? this.ctrl.formatarMesAno(item.conclusao) : '<span class="text-slate-300 font-normal">--</span>';

      htmlLinhas += `
        <tr class="hover:bg-slate-50/90 transition-colors border-b border-slate-100/90 group ${isExpandido ? 'bg-slate-50/70' : ''}">
          <td class="py-2 px-1.5 text-center whitespace-nowrap">
            <div class="flex items-center justify-center gap-1">
              ${temEtapas ? `
                <button
                  type="button"
                  onclick="app.tabelaComponent.toggleExpandirLinhaTabela('${this.ctrl.escapeAttrJs(item.id)}', event)"
                  class="w-5 h-5 rounded hover:bg-slate-200 text-slate-500 transition inline-flex items-center justify-center shrink-0 cursor-pointer"
                  title="${isExpandido ? 'Recolher etapas' : 'Expandir etapas'}"
                >
                  <i class="fa-solid ${isExpandido ? 'fa-chevron-down text-emerald-600' : 'fa-chevron-right text-[10px]'}"></i>
                </button>
              ` : '<span class="w-5 inline-block"></span>'}
              <button
                type="button"
                onclick="app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(item.id)}')"
                class="font-mono font-bold text-slate-800 hover:text-emerald-700 hover:underline text-xs inline-flex items-center gap-1 group/btn"
              >
                <span>${this.ctrl.escapeHtml(item.id)}</span>
                <i class="fa-solid fa-arrow-up-right-from-square text-[8px] text-slate-300 group-hover/btn:text-emerald-600 transition"></i>
              </button>
            </div>
          </td>
          <td class="py-2 px-2 min-w-0">
            <div class="font-medium text-slate-900 truncate text-xs flex items-center gap-1.5" title="${this.ctrl.escapeHtml(item.titulo)}">
              ${isPendencia ? '<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold shrink-0">Pendência</span>' : ''}
              ${projVinculadoId ? `<button type="button" onclick="app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(projVinculadoId)}')" class="px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[9px] font-mono font-semibold shrink-0 transition cursor-pointer" title="Ver projeto vinculado #${this.ctrl.escapeHtml(projVinculadoId)}"><i class="fa-solid fa-link text-[8px] mr-0.5"></i>#${this.ctrl.escapeHtml(projVinculadoId)}</button>` : ''}
              <span class="truncate">${this.ctrl.escapeHtml(item.titulo)}</span>
              ${pendenciasVinculadasCount > 0 ? `<button type="button" onclick="app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(item.id)}')" class="px-1.5 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-semibold shrink-0 transition cursor-pointer" title="Este projeto possui ${pendenciasVinculadasCount} pendência(s) vinculada(s)"><i class="fa-solid fa-clipboard-list text-[8px] mr-0.5"></i>${pendenciasVinculadasCount} pend.</button>` : ''}
            </div>
          </td>
          <td class="py-2 px-1.5 truncate">
            <span class="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-slate-200">
              ${this.ctrl.escapeHtml(item.cadeiaValor)}
            </span>
          </td>
          <td class="py-2 px-1.5 truncate">
            ${item.area
              ? `<span class="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-200/80">${this.ctrl.escapeHtml(item.area)}</span>`
              : '<span class="text-slate-300 text-[11px]">--</span>'}
          </td>
          <td class="py-2 px-1.5 text-slate-600 text-[11px] font-medium truncate">${this.ctrl.escapeHtml(item.equipe || '--')}</td>
          <td class="py-2 px-1 text-center whitespace-nowrap">${prioridadeBadge}</td>
          <td class="py-2 px-2 text-center whitespace-nowrap">${statusBadge}</td>
          <td class="py-2 pl-3 pr-2 text-slate-700 font-medium truncate text-xs">${this.ctrl.escapeHtml(item.responsavel)}</td>
          <td class="py-2 px-1.5 text-center whitespace-nowrap">
            <div class="flex items-center justify-center gap-1.5">
              <div class="w-9 bg-slate-200/80 rounded-full h-1.5 overflow-hidden shrink-0 border border-slate-300/40">
                <div class="bg-emerald-500 h-1.5 rounded-full transition-all duration-300" style="width: ${item.progresso}%;"></div>
              </div>
              <span class="font-mono text-[10px] text-slate-600 font-semibold min-w-[24px]">${item.progresso}%</span>
            </div>
          </td>
          <td class="py-2 px-1 text-center font-mono text-slate-600 text-[11px] font-medium whitespace-nowrap">${inicioFormatado}</td>
          <td class="py-2 px-1 text-center font-mono text-slate-600 text-[11px] font-medium whitespace-nowrap">${prazoFormatado}</td>
          <td class="py-2 px-1 text-center font-mono text-slate-600 text-[11px] font-medium whitespace-nowrap">${conclusaoFormatada}</td>
          <td class="py-2 px-1 text-center whitespace-nowrap">
            <div class="flex items-center justify-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onclick="app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(item.id)}')"
                class="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition text-[11px]"
                title="Ver detalhes"
              >
                <i class="fa-regular fa-eye"></i>
              </button>
              <button
                type="button"
                onclick="app.abrirModalEdicao('${this.ctrl.escapeAttrJs(item.id)}')"
                class="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition text-[11px]"
                title="Editar atividade completa"
              >
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
              <button
                type="button"
                onclick="app.confirmarExclusao('${this.ctrl.escapeAttrJs(item.id)}')"
                class="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition text-[11px]"
                title="Excluir"
              >
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </td>
        </tr>
      `;

      if (isExpandido && temEtapas) {
        htmlLinhas += `
          <tr class="bg-slate-100/60 border-b border-slate-200">
            <td colspan="13" class="p-3 pl-8 sm:pl-12">
              <div class="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
                <div class="px-3.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                  <span class="flex items-center gap-1.5">
                    <i class="fa-solid fa-code-branch text-emerald-600 text-[10px]"></i>
                    <span>Etapas da Atividade #${this.ctrl.escapeHtml(item.id)} (${etapas.length} etapas)</span>
                  </span>
                  <span class="text-[10px] text-slate-400 font-mono">Clique no lápis para editar uma etapa diretamente</span>
                </div>
                <div class="overflow-x-auto">
                  <table class="w-full text-left text-xs border-collapse min-w-max">
                    <thead class="bg-slate-50/80 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 select-none">
                      <tr>
                        <th class="py-2 px-2.5 text-center w-12">#</th>
                        <th class="py-2 px-3">Fase / Nome</th>
                        <th class="py-2 px-3">Título da Etapa</th>
                        <th class="py-2 px-3">Responsável</th>
                        <th class="py-2 px-2 text-center">Prioridade</th>
                        <th class="py-2 px-2 text-center">Início</th>
                        <th class="py-2 px-2 text-center">Programada</th>
                        <th class="py-2 px-2 text-center text-rose-700">Dt Replanejada</th>
                        <th class="py-2 px-2 text-center">Entrega</th>
                        <th class="py-2 px-2 text-center">Situação</th>
                        <th class="py-2 px-3">Observações</th>
                        <th class="py-2 px-2 text-center w-16">Ações</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      ${etapas.map((etapa, idxEtapa) => {
                        const isConcluida = Boolean(etapa.concluida || (etapa.dataEntrega && String(etapa.dataEntrega).trim() !== ''));
                        const temReplanejada = Boolean(etapa.dataReplanejada && String(etapa.dataReplanejada).trim() !== '');
                        const isReplanejadaAtraso = !isConcluida && temReplanejada;
                        const estiloFase = this.ctrl.obterEstiloEtapa(etapa.nome);
                        const prioBadge = etapa.prioridade 
                          ? this.ctrl.gerarBadgePrioridade(etapa.prioridade) 
                          : '<span class="text-slate-400 font-normal text-[10px]">--</span>';
                        const dtIni = etapa.dataInicio ? this.ctrl.formatarDataBR(etapa.dataInicio) : '--';
                        const dtProg = etapa.dataProgramada ? this.ctrl.formatarDataBR(etapa.dataProgramada) : '--';
                        const dtReplan = temReplanejada ? this.ctrl.formatarDataBR(etapa.dataReplanejada) : '--';
                        const dtFim = etapa.dataEntrega ? this.ctrl.formatarDataBR(etapa.dataEntrega) : (isConcluida ? 'Concluída' : '--');

                        return `
                          <tr class="${isReplanejadaAtraso ? 'bg-rose-50/30 hover:bg-rose-50/50' : 'hover:bg-slate-50/70'} transition">
                            <td class="py-2 px-2.5 text-center font-mono font-bold text-slate-500">${idxEtapa + 1}</td>
                            <td class="py-2 px-3">
                              <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold border ${estiloFase} whitespace-nowrap">
                                ${this.ctrl.escapeHtml(etapa.nome)}
                              </span>
                            </td>
                            <td class="py-2 px-3 font-medium text-slate-800">
                              ${this.ctrl.escapeHtml(etapa.titulo || '--')}
                            </td>
                            <td class="py-2 px-3 text-slate-700 font-medium">
                              ${this.ctrl.escapeHtml(etapa.responsavel || '--')}
                            </td>
                            <td class="py-2 px-2 text-center whitespace-nowrap">
                              ${prioBadge}
                            </td>
                            <td class="py-2 px-2 text-center font-mono text-[11px] text-slate-600">
                              ${dtIni}
                            </td>
                            <td class="py-2 px-2 text-center font-mono text-[11px] text-slate-700 font-medium">
                              ${dtProg}
                            </td>
                            <td class="py-2 px-2 text-center font-mono text-[11px] ${temReplanejada ? 'text-rose-700 font-bold' : 'text-slate-300'}">
                              ${dtReplan}
                            </td>
                            <td class="py-2 px-2 text-center font-mono text-[11px] ${isConcluida ? 'text-emerald-700 font-semibold' : 'text-slate-400'}">
                              ${dtFim}
                            </td>
                            <td class="py-2 px-2 text-center whitespace-nowrap">
                              ${isConcluida 
                                ? '<span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1"><i class="fa-solid fa-check text-[8px]"></i> Concluída</span>' 
                                : (isReplanejadaAtraso
                                  ? '<span class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1" title="Etapa replanejada consta como atraso"><i class="fa-solid fa-clock-rotate-left text-[8px]"></i> Replanejada</span>'
                                  : '<span class="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">Pendente</span>')}
                            </td>
                            <td class="py-2 px-3 text-slate-600 text-[11px] italic truncate max-w-xs" title="${this.ctrl.escapeHtml(etapa.obs || '')}">
                              ${this.ctrl.escapeHtml(etapa.obs || '--')}
                            </td>
                            <td class="py-2 px-2 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onclick="app.abrirModalEdicaoEtapaIndividual('${this.ctrl.escapeAttrJs(item.id)}', ${idxEtapa})"
                                class="w-6 h-6 inline-flex items-center justify-center rounded hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                                title="Editar esta etapa individualmente"
                              >
                                <i class="fa-solid fa-pen-to-square text-xs"></i>
                              </button>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </td>
          </tr>
        `;
      }
    });

    tbody.innerHTML = htmlLinhas;
  }
}

window.TabelaComponent = TabelaComponent;