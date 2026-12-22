// js/controllers/components/modaisComponent.js
class ModaisComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.itemParaExcluir = null;
    this.abaPreviewAtual = 'tb_Atividades';

    this.mesAnoPicker = typeof window.MesAnoPickerComponent === 'function'
      ? new window.MesAnoPickerComponent(controller)
      : null;
    this.configModal = typeof window.ConfigModalComponent === 'function'
      ? new window.ConfigModalComponent(controller)
      : null;
    this.detalhesModal = typeof window.DetalhesModalComponent === 'function'
      ? new window.DetalhesModalComponent(controller)
      : null;
    this.atividadeForm = typeof window.AtividadeFormComponent === 'function'
      ? new window.AtividadeFormComponent(controller)
      : null;

    this._configurarDelegacoes();
  }

  // --- Pontes de Estado Retrocompatíveis ---
  get editandoId() { return this.atividadeForm ? this.atividadeForm.editandoId : null; }
  set editandoId(v) { if (this.atividadeForm) this.atividadeForm.editandoId = v; }

  get etapasFormAtual() { return this.atividadeForm ? this.atividadeForm.etapasFormAtual : []; }
  set etapasFormAtual(v) { if (this.atividadeForm) this.atividadeForm.etapasFormAtual = v; }

  get abaFormAtiva() { return this.atividadeForm ? this.atividadeForm.abaFormAtiva : 'projeto'; }
  set abaFormAtiva(v) { if (this.atividadeForm) this.atividadeForm.abaFormAtiva = v; }

  get detalheItemAtual() { return this.detalhesModal ? this.detalhesModal.detalheItemAtual : null; }
  set detalheItemAtual(v) { if (this.detalhesModal) this.detalhesModal.detalheItemAtual = v; }

  get etapasDetalhesOriginais() { return this.detalhesModal ? this.detalhesModal.etapasDetalhesOriginais : []; }
  set etapasDetalhesOriginais(v) { if (this.detalhesModal) this.detalhesModal.etapasDetalhesOriginais = v; }

  _delegar(propAlvo, metodos) {
    metodos.forEach((nome) => {
      this[nome] = (...args) => {
        const alvo = this[propAlvo];
        if (alvo && typeof alvo[nome] === 'function') {
          return alvo[nome](...args);
        }
      };
    });
  }

  _configurarDelegacoes() {
    this._delegar('mesAnoPicker', [
      'abrirPopupMesAno', 'fecharPopupMesAno', 'popularSelectAnoPicker',
      'selecionarAnoPicker', 'alterarAnoPicker', 'atualizarGradeMesesPicker',
      'selecionarMesNoPicker', 'limparMesAnoPicker', 'selecionarEsteMesPicker'
    ]);

    this._delegar('configModal', [
      'abrirModalConfiguracoes', 'fecharModalConfiguracoes', 'renderizarTagsConfiguracao',
      'adicionarAnoConfig', 'removerAnoConfig', 'renomearStatusConfig', 'moverStatus',
      'adicionarStatusConfig', 'removerStatusConfig', 'adicionarPrioridadeConfig',
      'removerPrioridadeConfig', 'moverEtapa', 'removerEtapaConfig', 'adicionarEtapaConfig',
      'atualizarPesoEtapa', 'distribuirPesosEtapas', 'adicionarCadeiaValorConfig',
      'removerCadeiaValorConfig', 'adicionarCadeiaConfig', 'removerCadeiaConfig',
      'adicionarAreaConfig', 'removerAreaConfig', 'adicionarSubetapaConfig',
      'removerSubetapaConfig', 'adicionarEquipeConfig', 'removerEquipeConfig',
      'salvarConfiguracoesForm'
    ]);

    this._delegar('detalhesModal', [
      'abrirModalDetalhesId', 'fecharModalDetalhesId', 'fecharModalEdicaoEtapaIndividual',
      'aoAlternarConclusaoModalEtapaRapida', 'popularSelectAtividadesDependencia',
      'popularSelectEtapasDependencia', 'aoMudarTipoDependenciaModalRapida',
      'aoMudarAtividadeDependenciaModalRapida', 'abrirModalEdicaoEtapaIndividual',
      'salvarEdicaoEtapaIndividual', 'filtrarEtapasDetalheModal',
      'limparFiltrosEtapasDetalhe', 'renderizarEtapasDetalheModal',
      'renderizarChecklistDetalheModal', 'aoAlternarChecklistDetalhe'
    ]);

    this._delegar('atividadeForm', [
      'salvarRascunhoForm', 'limparRascunhoForm', 'restaurarRascunhoForm',
      'aoAlterarTipoDependenciaEtapaForm', 'aoAlterarAtividadeDependenciaEtapaForm',
      'aoAlterarEtapaDependenciaEtapaForm', 'atualizarEstadoBotaoProximaEtapa',
      'renderizarEtapasForm', 'aoAlterarPrioridadeEtapa', 'aoAlterarResponsavelEtapa',
      'aoAlterarDataInicioEtapa', 'aoAlterarTituloEtapa', 'aoAlternarConclusaoEtapa',
      'aoAlterarNomeEtapa', 'aoAlterarSubetapaEtapa', 'aoAlterarDataProgramadaEtapa', 'aoAlterarDataReplanejadaEtapa',
      'aoAlterarDataEntregaEtapa', 'aoAlterarObsEtapa', 'adicionarNovaEtapaSequencial',
      'atualizarObrigatoriedadeDatasPorStatus', 'alternarAbaForm', 'iniciarNovaPendenciaDoProjeto',
      'selecionarPendenciaVinculada', 'prepararNovaPendenciaVinculada', 'aoAlterarProjetoVinculadoPendencia',
      'abrirModalForm', 'abrirModalEdicao', 'removerEtapaSequencial', 'moverEtapaSequencial',
      'recalcularProgressoPelasEtapas', 'aplicarPesoEtapaAtual', 'fecharModalForm',
      'salvarItemForm', 'salvarPendenciaForm',
      'renderizarChecklistPendenciaForm', 'adicionarItemChecklistPendencia',
      'aoAlternarItemChecklistPendencia', 'aoAlterarTituloItemChecklistPendencia',
      'removerItemChecklistPendencia'
    ]);
  }

  // ================= MODAL DE EXCLUSÃO =================
  confirmarExclusao(id) {
    this.itemParaExcluir = window.DataUtils ? window.DataUtils.normalizarId(id) : String(id).trim();
    const item = this.ctrl.bancoDados.find(x => (window.DataUtils ? window.DataUtils.normalizarId(x.id) : String(x.id).trim()) === this.itemParaExcluir);
    this.ctrl._setText('exclusaoIdBadge', this.itemParaExcluir);
    this.ctrl._setText('exclusaoCadeiaBadge', item?.cadeiaValor || 'Projetos / Frentes');
    this.ctrl._setText('exclusaoTitulo', item?.titulo || this.itemParaExcluir);
    document.getElementById('modalConfirmacaoExclusao')?.classList.remove('hidden');
    const btnConf = document.getElementById('btnConfirmarExclusao');
    if (btnConf) btnConf.onclick = () => this.executarExclusao();
  }

  fecharModalExclusao() {
    this.itemParaExcluir = null;
    document.getElementById('modalConfirmacaoExclusao')?.classList.add('hidden');
  }

  async executarExclusao() {
    if (!this.itemParaExcluir) return;
    const idExcluido = this.itemParaExcluir;
    const idNormalizado = window.DataUtils ? window.DataUtils.normalizarId(idExcluido) : String(idExcluido).trim();
    this.ctrl.bancoDados = this.ctrl.bancoDados.filter(x => (window.DataUtils ? window.DataUtils.normalizarId(x.id) : String(x.id).trim()) !== idNormalizado);
    this.ctrl.exibirToast(`Registro ${idExcluido} removido com sucesso!`, 'info');
    this.fecharModalExclusao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.aplicarFiltros(false);
    this.ctrl.configurarRedimensionamentoTabela();
    this.ctrl.atualizarPainelExecutivo();

    await this.ctrl.excluirAtividadeCloud(idExcluido);
  }

  // ================= MODAL PREVIEW CÉLULAS EXCEL =================
  alternarAbaPreview(nomeAba) {
    this.abaPreviewAtual = nomeAba;
    const btns = {
      'tb_Atividades': document.getElementById('btnAbaPreviewAtividades'),
      'tb_Detalhes_ID': document.getElementById('btnAbaPreviewDetalhes'),
      'tb_Configuracoes': document.getElementById('btnAbaPreviewConfig')
    };
    Object.values(btns).forEach(b => {
      if (b) b.className = 'text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white transition';
    });
    if (btns[nomeAba]) {
      btns[nomeAba].className = 'text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold transition';
    }
    try {
      this.renderizarConteudoPreviewExcel();
    } catch (err) {
      console.error('Erro ao renderizar conteúdo do Excel:', err);
    }
  }

  abrirModalPreviewExcel() {
    const modal = document.getElementById('modalPreviewExcel');
    if (!modal) {
      this.ctrl.exibirToast('Elemento modalPreviewExcel não encontrado no HTML!', 'erro');
      return;
    }
    modal.classList.remove('hidden');
    this.alternarAbaPreview('tb_Atividades');
  }

  renderizarConteudoPreviewExcel() {
    const thead = document.getElementById('previewExcelGridHead');
    const tbody = document.getElementById('previewExcelGridBody');
    const formulaBar = document.getElementById('previewFormulaBar');
    if (!thead || !tbody || !formulaBar) return;

    if (this.abaPreviewAtual === 'tb_Atividades') {
      formulaBar.innerText = '=TABLE[tb_Atividades] (ID, Titulo, Projetos_Frentes, Equipe, Prioridade, Status, Etapa, Data_Inicio, Data_Programada, Prazo_Mes, Progresso)';
      thead.innerHTML = `
        <tr>
          <th class="w-10 py-1 bg-slate-200 text-center border-r border-slate-200">#</th>
          <th class="w-16 py-1 px-2 border-r border-slate-200 text-left">A (ID)</th>
          <th class="w-44 py-1 px-2 border-r border-slate-200 text-left">B (Titulo)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-left">C (Projetos_Frentes)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-left">D (Equipe)</th>
          <th class="w-20 py-1 px-2 border-r border-slate-200 text-center">E (Prioridade)</th>
          <th class="w-20 py-1 px-2 border-r border-slate-200 text-center">F (Status)</th>
          <th class="w-20 py-1 px-2 border-r border-slate-200 text-center">G (Etapa)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">H (Data Inicio)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">I (Data Prog.)</th>
          <th class="w-20 py-1 px-2 border-r border-slate-200 text-center">J (Prazo Mês)</th>
          <th class="w-16 py-1 px-2 text-right">K (%)</th>
        </tr>
      `;
      tbody.innerHTML = (this.ctrl.bancoDados || []).map((item, index) => {
        const prioTexto = String(item.prioridade || '').trim();
        const prioCurta = prioTexto ? prioTexto.split(' ')[0] : '--';
        return `
          <tr class="hover:bg-slate-50">
            <td class="py-1 bg-slate-100 text-center text-slate-500 border-r border-slate-200 font-mono text-[10px]">${index + 2}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-slate-900 font-semibold">${item.id}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-slate-800 truncate">${this.ctrl.escapeHtml(item.titulo)}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-slate-700">${this.ctrl.escapeHtml(item.cadeiaValor)}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-slate-700">${this.ctrl.escapeHtml(item.equipe)}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center">${prioCurta}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center">${item.status}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center font-semibold text-emerald-700">${this.ctrl.escapeHtml(item.etapa || 'Dev')}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px]">${item.etapaDataInicio || '-'}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px]">${item.etapaInicio || '-'}</td>
            <td class="py-1 px-2 border-r border-slate-200 text-center font-mono">${item.prazo || '-'}</td>
            <td class="py-1 px-2 text-right font-mono text-emerald-700 font-medium">${item.progresso}%</td>
          </tr>
        `;
      }).join('');
    } else if (this.abaPreviewAtual === 'tb_Detalhes_ID') {
      formulaBar.innerText = '=TABLE[tb_Detalhes_ID] (ID, Atividade, Etapa_Atual, Dt_Inicio, Dt_Programada, Dt_Replanejada, Dt_Conclusao, Obs, Progresso_Pct)';
      thead.innerHTML = `
        <tr>
          <th class="w-10 py-1 bg-slate-200 text-center border-r border-slate-200">#</th>
          <th class="w-16 py-1 px-2 border-r border-slate-200 text-left">A (ID)</th>
          <th class="w-40 py-1 px-2 border-r border-slate-200 text-left">B (Atividade)</th>
          <th class="w-20 py-1 px-2 border-r border-slate-200 text-center">C (Etapa)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">D (Dt Inicio)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">E (Dt Programada)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">F (Dt Replanejada)</th>
          <th class="w-24 py-1 px-2 border-r border-slate-200 text-center">G (Dt Conclusão)</th>
          <th class="w-48 py-1 px-2 border-r border-slate-200 text-left">H (Observações)</th>
          <th class="w-16 py-1 px-2 text-right">I (%)</th>
        </tr>
      `;
      tbody.innerHTML = (this.ctrl.bancoDados || []).map((item, index) => `
        <tr class="hover:bg-slate-50">
          <td class="py-1 bg-slate-100 text-center text-slate-500 border-r border-slate-200 font-mono text-[10px]">${index + 2}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-slate-900 font-bold">${item.id}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-slate-800 truncate">${this.ctrl.escapeHtml(item.titulo)}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-center font-semibold text-emerald-800">${this.ctrl.escapeHtml(item.etapa || 'Dev')}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px]">${item.etapaDataInicio || '-'}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px]">${item.etapaInicio || '-'}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px] ${item.etapaReplanejada ? 'text-rose-700 font-semibold' : ''}">${item.etapaReplanejada || '-'}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-center font-mono text-[10px]">${item.etapaFim || '-'}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-slate-600 truncate" title="${this.ctrl.escapeHtml(item.etapaObs || '')}">${this.ctrl.escapeHtml(item.etapaObs || '-')}</td>
          <td class="py-1 px-2 text-right font-mono text-emerald-700">${item.progresso}%</td>
        </tr>
      `).join('');
    } else {
      formulaBar.innerText = '=TABLE[tb_Configuracoes] (Tipo, Chave, Valor)';
      thead.innerHTML = `
        <tr>
          <th class="w-10 py-1 bg-slate-200 text-center border-r border-slate-200">#</th>
          <th class="w-32 py-1 px-2 border-r border-slate-200 text-left">A (Tipo)</th>
          <th class="w-56 py-1 px-2 border-r border-slate-200 text-left">B (Chave)</th>
          <th class="py-1 px-2 text-left">C (Valor / Peso)</th>
        </tr>
      `;
      const linhasConfig = [
        { tipo: 'PARAMETRO', chave: 'Organizacao', valor: this.ctrl.configuracoes.organizacao },
        { tipo: 'PARAMETRO', chave: 'Ciclo', valor: this.ctrl.configuracoes.ciclo },
        ...(this.ctrl.configuracoes.statusList || []).map((st, i) => ({ tipo: 'STATUS', chave: st, valor: String(i + 1) })),
        ...(this.ctrl.configuracoes.prioridades || ['P0 - Crítica', 'P1 - Alta', 'P2 - Média', 'P3 - Baixa']).map((pr, i) => ({ tipo: 'PRIORIDADE', chave: pr, valor: String(i + 1) })),
        ...(this.ctrl.configuracoes.etapas || []).map(e => ({ tipo: 'ETAPA', chave: typeof e === 'string' ? e : e.nome, valor: `${typeof e === 'string' ? 50 : e.peso}%` })),
        ...(this.ctrl.configuracoes.subetapas || []).map(sub => ({ tipo: 'SUBETAPA', chave: sub, valor: 'Ativo' })),
        ...(this.ctrl.configuracoes.listaCadeiaValor || []).map(cv => ({ tipo: 'CADEIA_VALOR', chave: cv, valor: 'Ativo' })),
        ...(this.ctrl.configuracoes.cadeiasValor || []).map(c => ({ tipo: 'PROJETO_FRENTE', chave: c, valor: 'Ativo' })),
        ...(this.ctrl.configuracoes.areas || []).map(ar => ({ tipo: 'AREA', chave: ar, valor: 'Ativo' })),
        ...(this.ctrl.configuracoes.equipes || []).map(eq => ({ tipo: 'EQUIPE', chave: eq, valor: 'Ativo' })),
        ...(this.ctrl.configuracoes.anosRoadmap || []).map(ano => ({ tipo: 'ANO_ROADMAP', chave: String(ano), valor: 'Ativo' }))
      ];
      tbody.innerHTML = linhasConfig.map((item, index) => `
        <tr class="hover:bg-slate-50">
          <td class="py-1 bg-slate-100 text-center text-slate-500 border-r border-slate-200 font-mono text-[10px]">${index + 2}</td>
          <td class="py-1 px-2 border-r border-slate-200 font-bold text-slate-700">${item.tipo}</td>
          <td class="py-1 px-2 border-r border-slate-200 text-slate-900">${this.ctrl.escapeHtml(item.chave)}</td>
          <td class="py-1 px-2 font-mono font-semibold text-emerald-800">${this.ctrl.escapeHtml(item.valor)}</td>
        </tr>
      `).join('');
    }
  }

  fecharModalPreviewExcel() {
    document.getElementById('modalPreviewExcel')?.classList.add('hidden');
  }
}

window.ModaisComponent = ModaisComponent;