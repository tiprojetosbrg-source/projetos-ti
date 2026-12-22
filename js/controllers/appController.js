// js/controllers/appController.js
class AppController {
  constructor() {
    this.bancoDados = [];
    this.configuracoes = { ...window.configuracoesPadrao };
    this.eventBus = typeof window.EventBus === 'function' ? new window.EventBus() : null;
    this.excelService = new window.ExcelService();
    this.firebaseService = typeof window.FirebaseService === 'function'
      ? new window.FirebaseService()
      : null;

    // 1. Submódulos Modularizados
    this.atrasosComponent = typeof window.AtrasosComponent === 'function'
      ? new window.AtrasosComponent(this)
      : null;
    this.tabelaComponent = typeof window.TabelaComponent === 'function'
      ? new window.TabelaComponent(this)
      : null;
    this.roadmapComponent = typeof window.RoadmapComponent === 'function'
      ? new window.RoadmapComponent(this)
      : null;
    this.executivoComponent = typeof window.ExecutivoComponent === 'function'
      ? new window.ExecutivoComponent(this)
      : null;
    this.modaisComponent = typeof window.ModaisComponent === 'function'
      ? new window.ModaisComponent(this)
      : null;
    this.visaoExecutivaComponent = typeof window.VisaoExecutivaComponent === 'function'
      ? new window.VisaoExecutivaComponent(this)
      : null;

    this.atualizacaoMassaComponent = typeof AtualizacaoMassaComponent !== 'undefined'
      ? new AtualizacaoMassaComponent(this)
      : null;

    this.visaoAtiva = 'executivo';
    this._visoesDesatualizadas = { executivo: true, atividades: true, roadmap: true };
    this.filtroApenasForaDoPrazo = false;

    // Paginação delegada
    this.itensPorPagina = 10;
    this.paginaAtual = 1;
    this.itensFiltradosAtuais = [];

    this.pendenciaSincronizacaoExterna = false;
    this._savingCount = 0;
    this.primeiraCargaFirebaseConcluida = false;

    this._configurarDelegacoesSubmodulos();
  }

  get isSaving() {
    return this._savingCount > 0;
  }

  // --- Pontes de Sincronização (Getters & Setters) ---
  get editandoId() { return this.modaisComponent ? this.modaisComponent.editandoId : null; }
  set editandoId(v) { if (this.modaisComponent) this.modaisComponent.editandoId = v; }

  get itemParaExcluir() { return this.modaisComponent ? this.modaisComponent.itemParaExcluir : null; }
  set itemParaExcluir(v) { if (this.modaisComponent) this.modaisComponent.itemParaExcluir = v; }

  get etapasFormAtual() { return this.modaisComponent ? this.modaisComponent.etapasFormAtual : []; }
  set etapasFormAtual(v) { if (this.modaisComponent) this.modaisComponent.etapasFormAtual = v; }

  get statusFiltroPainelAtivo() { return this.executivoComponent ? this.executivoComponent.statusFiltroPainelAtivo : 'Não iniciado'; }
  set statusFiltroPainelAtivo(v) { if (this.executivoComponent) this.executivoComponent.statusFiltroPainelAtivo = v; }

  get ordemRadarCriticos() { return this.executivoComponent ? this.executivoComponent.ordemRadarCriticos : []; }
  set ordemRadarCriticos(v) { if (this.executivoComponent) this.executivoComponent.ordemRadarCriticos = v; }

  get roadmapAnosSelecionados() { return this.roadmapComponent ? this.roadmapComponent.roadmapAnosSelecionados : [2026]; }
  set roadmapAnosSelecionados(v) { if (this.roadmapComponent) this.roadmapComponent.roadmapAnosSelecionados = v; }

  get roadmapMesesGrade() { return this.roadmapComponent ? this.roadmapComponent.roadmapMesesGrade : []; }
  set roadmapMesesGrade(v) { if (this.roadmapComponent) this.roadmapComponent.roadmapMesesGrade = v; }

  get roadmapAgrupamento() { return this.roadmapComponent ? this.roadmapComponent.roadmapAgrupamento : 'cadeiaValor'; }
  set roadmapAgrupamento(v) { if (this.roadmapComponent) this.roadmapComponent.roadmapAgrupamento = v; }

  // --- Helpers de UI e Formatação (delegados para UiUtils / DataUtils) ---
  _setText(id, text) {
    if (window.UiUtils) return window.UiUtils.setText(id, text);
    const el = document.getElementById(id);
    if (el) el.innerText = text;
  }

  _setValue(id, val) {
    if (window.UiUtils) return window.UiUtils.setValue(id, val);
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  escapeHtml(str) {
    if (window.UiUtils) return window.UiUtils.escapeHtml(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  escapeAttrJs(str) {
    if (window.UiUtils) return window.UiUtils.escapeAttrJs(str);
    if (str === null || str === undefined) return '';
    return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\r/g, '').replace(/\n/g, '\\n');
  }

  formatarMesAno(dataStr) {
    if (!dataStr) return '--';
    const s = String(dataStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const [ano, mes, dia] = s.slice(0, 10).split('-');
      return `${dia}/${mes}/${ano}`;
    }
    const partes = s.split('-');
    if (partes.length >= 2) {
      const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const mesNum = parseInt(partes[1], 10) - 1;
      const ano = partes[0];
      if (mesNum >= 0 && mesNum < 12) return `${meses[mesNum]}/${ano}`;
    }
    return dataStr;
  }

  formatarDataBR(dataStr) {
    if (window.DataUtils && typeof window.DataUtils.formatarDataBR === 'function') {
      return window.DataUtils.formatarDataBR(dataStr);
    }
    if (!dataStr) return '--';
    const d = this.parseData(dataStr);
    if (!d) return dataStr;
    const dia = String(d.getDate()).padStart(2, '0');
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const ano = d.getFullYear();
    return `${dia}/${mes}/${ano}`;
  }

  parseData(str) {
    return window.DataUtils ? window.DataUtils.parseData(str) : null;
  }

  normalizarEtapa(etapa, fallbackPadrao = 'Planejamento') {
    return window.DataUtils ? window.DataUtils.normalizarEtapa(etapa, fallbackPadrao) : etapa;
  }

  normalizarStatus(status, fallbackPadrao = 'Não iniciado') {
    return window.DataUtils ? window.DataUtils.normalizarStatus(status, fallbackPadrao) : status;
  }

  gerarBadgePrioridade(p) {
    return window.UiUtils ? window.UiUtils.gerarBadgePrioridade(p) : (p || '--');
  }

  gerarBadgeStatus(s) {
    return window.UiUtils ? window.UiUtils.gerarBadgeStatus(s, v => this.normalizarStatus(v)) : this.escapeHtml(s);
  }

  obterEstiloEtapa(etapa) {
    return window.UiUtils ? window.UiUtils.obterEstiloEtapa(etapa) : 'bg-slate-100 text-slate-700 border-slate-200';
  }

  obterPesoDaEtapa(nomeEtapa) {
    if (!nomeEtapa) return 0;
    const encontrada = this.configuracoes.etapas.find(e => e.nome.toLowerCase() === String(nomeEtapa).trim().toLowerCase());
    return encontrada ? encontrada.peso : 0;
  }

  gerarProximoId() {
    const idsNumericos = this.bancoDados
      .map(item => parseInt(String(item.id).replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n));
    return idsNumericos.length === 0 ? '101' : String(Math.max(...idsNumericos) + 1);
  }

  // Mantém retrocompatibilidade caso algum componente chame salvarNoLocalStorage()
  salvarNoLocalStorage() {
    window.StorageUtils?.setJson(window.STORAGE_KEYS.CONFIG_CACHE, this.configuracoes);
  }

  // --- Autenticação Firebase ---
  async realizarLoginFirebase(event) {
    if (event) event.preventDefault();
    const email = document.getElementById('loginEmail')?.value.trim();
    const senha = document.getElementById('loginSenha')?.value;
    const erroBox = document.getElementById('loginErroMsg');
    const btn = document.getElementById('btnSubmitLogin');

    if (!email || !senha) return;

    if (erroBox) {
      erroBox.classList.add('hidden');
      erroBox.innerText = '';
    }
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i><span>Autenticando...</span>';
    }

    try {
      await this.firebaseService.loginComEmailSenha(email, senha);
      document.getElementById('modalLoginFirebase')?.classList.add('hidden');
      this.exibirToast('Sessão iniciada com sucesso!', 'sucesso');
    } catch (err) {
      console.error('Erro de login Firebase:', err);
      let msg = 'Não foi possível entrar. Verifique e-mail e senha.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        msg = 'E-mail ou senha inválidos.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Muitas tentativas. Aguarde alguns instantes e tente novamente.';
      }
      if (erroBox) {
        erroBox.innerText = msg;
        erroBox.classList.remove('hidden');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket text-xs"></i><span>Acessar Painel</span>';
      }
    }
  }

  async realizarLogoutFirebase() {
    if (!this.firebaseService) return;
    try {
      await this.firebaseService.logout();
      this.bancoDados = [];
      this.primeiraCargaFirebaseConcluida = false;
      this.atualizarBadgeConexaoFirebase(null);
      document.getElementById('modalLoginFirebase')?.classList.remove('hidden');
      this.exibirToast('Você saiu da conta.', 'info');
    } catch (err) {
      console.error('Erro ao sair:', err);
    }
  }

  atualizarBadgeConexaoFirebase(user, sincronizando = false) {
    const dot = document.getElementById('statusIndicatorDot');
    const text = document.getElementById('statusIndicatorText');
    const badge = document.getElementById('fileStatusBadge');
    const lblFooter = document.getElementById('lblNomeArquivo');
    const btnLogout = document.getElementById('btnLogoutFirebase');

    if (user) {
      const emailCurto = user.email || 'Conectado';
      if (dot) dot.className = sincronizando ? 'w-2 h-2 rounded-full bg-amber-500 animate-ping' : 'w-2 h-2 rounded-full bg-emerald-500';
      if (badge) badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium';
      if (text) {
        text.innerText = emailCurto;
        text.title = `Conectado ao Firebase: ${emailCurto}`;
      }
      if (lblFooter) lblFooter.innerText = `Firebase Cloud (${emailCurto})`;
      btnLogout?.classList.remove('hidden');
    } else {
      if (dot) dot.className = 'w-2 h-2 rounded-full bg-rose-500';
      if (badge) badge.className = 'flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600';
      if (text) text.innerText = 'Desconectado';
      if (lblFooter) lblFooter.innerText = 'Aguardando autenticação...';
      btnLogout?.classList.add('hidden');
    }
  }

  // --- Normalização e Regras de Negócio ---
  migrarStatusLegado() {
    let alterou = false;
    if (this.configuracoes.statusList) {
      this.configuracoes.statusList = this.configuracoes.statusList.map(s => {
        const normalizado = this.normalizarStatus(s, 'Não iniciado');
        if (normalizado !== s) alterou = true;
        return normalizado;
      });
      this.configuracoes.statusList = [...new Set(this.configuracoes.statusList)];
    }
    if (this.bancoDados && this.bancoDados.length > 0) {
      this.bancoDados.forEach(item => {
        const normalizado = this.normalizarStatus(item.status, 'Não iniciado');
        if (normalizado !== item.status) {
          item.status = normalizado;
          alterou = true;
        }
      });
    }
    this.statusFiltroPainelAtivo = this.normalizarStatus(this.statusFiltroPainelAtivo, 'Não iniciado');
    return alterou;
  }

  normalizarEtapasConfiguracao() {
    this.configuracoes.etapas = (this.configuracoes.etapas || []).map(etapa => {
      let nome = typeof etapa === 'string' ? etapa : etapa.nome;
      nome = window.DataUtils ? window.DataUtils.normalizarEtapa(nome) : String(nome).trim();
      let peso = typeof etapa === 'object' ? parseInt(etapa.peso, 10) : NaN;
      if (isNaN(peso)) {
        let pesoPadrao = 50;
        const eLower = nome.toLowerCase();
        if (eLower.includes('não') || eLower.includes('nao') || eLower.includes('planej')) pesoPadrao = 0;
        else if (eLower.includes('dev')) pesoPadrao = 20;
        else if (eLower.includes('qa')) pesoPadrao = 50;
        else if (eLower.includes('uat')) pesoPadrao = 75;
        else if (eLower.includes('ag')) pesoPadrao = 90;
        else if (eLower.includes('produ') || eLower.includes('conclu')) pesoPadrao = 100;
        peso = pesoPadrao;
      }
      return { nome, peso: Math.min(100, Math.max(0, peso)) };
    }).filter(e => e.nome.toLowerCase() !== 'a fazer');
  }

  recalcularProgressoItem(item) {
    if (window.DataUtils) {
      const { progresso, etapa } = window.DataUtils.calcularProgressoEEtapa(item, this.configuracoes.etapas);
      item.progresso = progresso;
      item.etapa = etapa;
      return;
    }
    const statusNorm = this.normalizarStatus(item.status);
    if (statusNorm === 'Concluído') {
      item.progresso = 100;
      return;
    }
    item.progresso = this.obterPesoDaEtapa(item.etapa || 'Dev');
  }

  recalcularProgressoTodasAtividades(notificar = false) {
    if (!this.bancoDados || this.bancoDados.length === 0) return;
    this.bancoDados.forEach(item => this.recalcularProgressoItem(item));
    this.notificarAtualizacaoDados({ evento: 'dados:recalculados', atualizarFiltros: false });
    if (notificar) this.exibirToast('Progresso das atividades recalculado!', 'sucesso');
  }

  /**
   * Atualiza indicadores globais e re-renderiza apenas a aba ativa,
   * marcando as demais abas ocultas para atualização sob demanda ao alternar.
   */
  notificarAtualizacaoDados({ evento = 'dados:atualizados', resetarPagina = false, atualizarFiltros = true } = {}) {
    this._visoesDesatualizadas = { executivo: true, atividades: true, roadmap: true };

    if (atualizarFiltros) {
      this.atualizarListasDeFiltro();
    }

    this._setText('badgeTabAtividades', this.bancoDados.length);
    this._setText('lblSubheaderCiclo', this.configuracoes.ciclo || 'Ciclo Q4 2026');
    this._setText('lblHeaderTitulo', this.configuracoes.organizacao || 'Prioridades dos Projetos BRG');
    this.calcularKpis();

    this.renderizarVisaoAtiva({ resetarPagina });
    this.eventBus?.emit(evento, { total: this.bancoDados.length, visaoAtiva: this.visaoAtiva });
  }

  renderizarVisaoAtiva({ resetarPagina = false } = {}) {
    if (this.visaoAtiva === 'executivo') {
      this.atualizarPainelExecutivo();
      this._visoesDesatualizadas.executivo = false;
    } else if (this.visaoAtiva === 'atividades') {
      this.aplicarFiltros(resetarPagina);
      this.configurarRedimensionamentoTabela();
      this._visoesDesatualizadas.atividades = false;
    } else if (this.visaoAtiva === 'roadmap') {
      this.popularDropdownHorizonteAnos();
      this.atualizarGradeTemporalRoadmap();
      this.renderizarRoadmap();
      this._visoesDesatualizadas.roadmap = false;
    }
  }

  // --- Persistência Unificada (Firebase Firestore) ---
  async _executarGravacaoCloud(operacao, { manual = false, msgSucesso = 'Dados sincronizados com o Firebase!' } = {}) {
    if (!this.firebaseService || !this.firebaseService.usuarioAtual) {
      this.exibirToast('Faça login para salvar alterações na nuvem.', 'erro');
      return false;
    }

    this._savingCount++;
    const btn = document.getElementById('btnSalvarManual');
    btn?.classList.add('pulse-save');

    this.migrarStatusLegado();
    this.normalizarEtapasConfiguracao();

    try {
      this.atualizarBadgeConexaoFirebase(this.firebaseService.usuarioAtual, true);
      await operacao();
      this.atualizarHorarioSincronizacao();
      this.atualizarBadgeConexaoFirebase(this.firebaseService.usuarioAtual, this._savingCount > 1);
      if (manual) this.exibirToast(msgSucesso, 'sucesso');
      return true;
    } catch (err) {
      console.error('Erro ao salvar no Firebase:', err);
      this.atualizarBadgeConexaoFirebase(this.firebaseService?.usuarioAtual, false);
      const msgErro = (err && (err.code === 'BLOQUEIO_INTEGRIDADE' || err.code === 'ID_JA_EXISTE') && err.message)
        ? err.message
        : 'Erro ao salvar no Firebase. Verifique sua conexão ou permissões.';
      this.exibirToast(msgErro, 'erro');
      return false;
    } finally {
      this._savingCount = Math.max(0, this._savingCount - 1);
      if (this._savingCount === 0 && btn) {
        setTimeout(() => btn.classList.remove('pulse-save'), 300);
      }
    }
  }

  async salvarAtividadeCloud(idModificado, opcoes = {}) {
    const normalizar = id => (window.DataUtils ? window.DataUtils.normalizarId(id) : String(id || '').trim());
    const idBusca = normalizar(idModificado);
    const item = this.bancoDados.find(x => normalizar(x.id) === idBusca);
    if (!item) return false;

    return this._executarGravacaoCloud(async () => {
      await this.firebaseService.salvarAtividade(item, this.configuracoes.etapas, opcoes);
    }, { manual: Boolean(opcoes.manual) });
  }

  async excluirAtividadeCloud(idModificado) {
    const normalizar = id => (window.DataUtils ? window.DataUtils.normalizarId(id) : String(id || '').trim());
    const idBusca = normalizar(idModificado);
    if (!idBusca) return false;

    return this._executarGravacaoCloud(async () => {
      await this.firebaseService.excluirAtividade(idBusca);
    });
  }

  async salvarConfiguracoesCloud(itensRecalculados = []) {
    return this._executarGravacaoCloud(async () => {
      await this.firebaseService.salvarConfiguracoes(this.configuracoes);
      if (Array.isArray(itensRecalculados) && itensRecalculados.length > 0) {
        await this.firebaseService.salvarLoteAtividades(itensRecalculados, this.configuracoes.etapas, { atualizarContador: false });
      }
    });
  }

  async salvarLoteAtividadesCloud(itensAlterados = [], opcoes = {}) {
    if (!Array.isArray(itensAlterados) || itensAlterados.length === 0) return true;
    return this._executarGravacaoCloud(async () => {
      await this.firebaseService.salvarLoteAtividades(itensAlterados, this.configuracoes.etapas, {
        atualizarContador: Boolean(opcoes.atualizarContador)
      });
    }, { manual: Boolean(opcoes.manual) });
  }

  // Wrapper retrocompatível para chamadas legadas de persistência
  async salvarNoExcel(manual = false, idModificado = null, acao = 'upsert') {
    if (idModificado !== null && idModificado !== undefined) {
      if (acao === 'delete') {
        return this.excluirAtividadeCloud(idModificado);
      }
      return this.salvarAtividadeCloud(idModificado, { manual });
    }
    if (acao === 'config') {
      return this.salvarConfiguracoesCloud([]);
    }
    return this._executarGravacaoCloud(async () => {
      await this.firebaseService.salvarConfiguracoes(this.configuracoes);
      if (this.bancoDados.length > 0) {
        await this.firebaseService.salvarLoteAtividades(this.bancoDados, this.configuracoes.etapas, { atualizarContador: false });
      }
    }, { manual });
  }

  // --- Importação e Exportação Excel (.xlsx) ---
  async vincularArquivo() {
    try {
      const resultado = await this.excelService.abrirArquivoDoDisco();
      if (!resultado) return;
      await this._processarImportacaoExcelParaFirebase(resultado.dados, resultado.configs, resultado.nome);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err);
        this.exibirToast('Não foi possível ler o arquivo Excel selecionado.', 'erro');
      }
    }
  }

  processarArquivoFallback(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        this.excelService.verificarSheetJsDisponivel();
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        const dados = this.excelService.extrairRegistros(workbook);
        const configs = this.excelService.extrairConfiguracoes(workbook);
        await this._processarImportacaoExcelParaFirebase(dados, configs, file.name);
      } catch (err) {
        console.error(err);
        this.exibirToast('Erro ao importar planilha Excel.', 'erro');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async _processarImportacaoExcelParaFirebase(dadosImportados, configsImportadas, nomeArquivo) {
    if (!this.firebaseService || !this.firebaseService.usuarioAtual) {
      this.exibirToast('Autentique-se antes de importar uma planilha.', 'erro');
      return;
    }

    const total = Array.isArray(dadosImportados) ? dadosImportados.length : 0;
    if (total === 0 && !configsImportadas) {
      this.exibirToast('A planilha selecionada não possui registros válidos.', 'info');
      return;
    }

    this.exibirToast(`Importando ${total} registros de "${nomeArquivo}" para o Firebase...`, 'info');
    this.atualizarBadgeConexaoFirebase(this.firebaseService.usuarioAtual, true);

    try {
      await this.firebaseService.importarEmLote(dadosImportados || [], configsImportadas || null);
      this.atualizarHorarioSincronizacao();
      this.exibirToast(`Importação concluída: ${total} atividades enviadas para o banco!`, 'sucesso');
    } catch (err) {
      console.error('Erro na importação em lote:', err);
      this.exibirToast('Falha ao enviar os dados do Excel para o Firebase.', 'erro');
    } finally {
      this.atualizarBadgeConexaoFirebase(this.firebaseService.usuarioAtual, false);
    }
  }

  baixarCopiaXlsx() {
    this.migrarStatusLegado();
    this.excelService.baixarCopiaLocal(this.bancoDados, this.configuracoes, 'Projetos_BRG_Backup.xlsx');
    this.exibirToast('Exportação Excel (.xlsx) concluída!', 'sucesso');
  }

  // --- Listeners em Tempo Real e Atualização da UI ---
  iniciarSincronizacaoTempoReal() {
    if (!this.firebaseService) return;

    this.firebaseService.iniciarListeners({
      onAtividadesChange: async (listaAtividades, hasPendingWrites) => {
        // Se o banco estiver 100% vazio na primeira carga, popula com o mock inicial para facilitar o start
        if (!this.primeiraCargaFirebaseConcluida && listaAtividades.length === 0 && !hasPendingWrites) {
          this.primeiraCargaFirebaseConcluida = true;
          const iniciais = (window.dadosIniciaisMock || []).map(item =>
            window.DataUtils ? window.DataUtils.sanitizarAtividade(item, this.configuracoes.etapas) : item
          );
          if (iniciais.length > 0) {
            await this.firebaseService.importarEmLote(iniciais, this.configuracoes);
            return;
          }
        }

        this.primeiraCargaFirebaseConcluida = true;
        this.bancoDados = listaAtividades.map(item =>
          window.DataUtils ? window.DataUtils.sanitizarAtividade(item, this.configuracoes.etapas) : item
        );

        this.migrarStatusLegado();
        this.bancoDados.forEach(item => this.recalcularProgressoItem(item));

        this.notificarAtualizacaoDados({ evento: 'dados:atualizados', resetarPagina: false, atualizarFiltros: true });
        this.atualizarHorarioSincronizacao();
        this.atualizarBadgeConexaoFirebase(this.firebaseService.usuarioAtual, hasPendingWrites);
      },
      onConfiguracoesChange: (cfgRemota) => {
        if (!cfgRemota) return;
        this.configuracoes = {
          ...window.configuracoesPadrao,
          ...cfgRemota
        };
        this.migrarStatusLegado();
        this.normalizarEtapasConfiguracao();
        this.bancoDados.forEach(item => this.recalcularProgressoItem(item));
        this.notificarAtualizacaoDados({ evento: 'config:atualizadas', resetarPagina: false, atualizarFiltros: true });
      },
      onErro: () => {
        this.exibirToast('Oscilação na conexão com o Firebase. Operando em cache offline.', 'info');
      }
    });
  }

  atualizarHorarioSincronizacao() {
    this._setText('kpiUltimoSync', new Date().toLocaleTimeString('pt-BR'));
  }

  atualizarListasDeFiltro() {
    this.migrarStatusLegado();

    // Popular Áreas (Filtro da Tabela e Select do Formulário)
    const listaAreas = [...new Set([
      ...(this.configuracoes.areas || []),
      ...(this.bancoDados || []).map(x => x.area)
    ])].filter(Boolean);

    const selFiltroArea = document.getElementById('filtroArea');
    if (selFiltroArea) {
      const valAtual = selFiltroArea.value;
      selFiltroArea.innerHTML = '<option value="">Todas as Áreas</option>' +
        listaAreas.map(a => `<option value="${this.escapeHtml(a)}" ${a === valAtual ? 'selected' : ''}>${this.escapeHtml(a)}</option>`).join('');
    }

    const selInputArea = document.getElementById('inputArea');
    if (selInputArea) {
      const valAtual = selInputArea.value;
      selInputArea.innerHTML = '<option value="">Não informada</option>' +
        listaAreas.map(a => `<option value="${this.escapeHtml(a)}" ${a === valAtual ? 'selected' : ''}>${this.escapeHtml(a)}</option>`).join('');
    }

    // 1. Listas oficiais ativas nas Configurações (fonte da verdade para cadastro/edição)
    const macroConfig = Array.isArray(this.configuracoes.listaCadeiaValor)
      ? [...this.configuracoes.listaCadeiaValor].filter(Boolean)
      : ['Operações', 'Comercial', 'Financeiro', 'Tecnologia', 'Suprimentos'];
    const cadeiasConfig = [...(this.configuracoes.cadeiasValor || [])].filter(Boolean);
    const equipesConfig = [...(this.configuracoes.equipes || [])].filter(Boolean);

    // 2. Listas completas para Filtros de Consulta (inclui valores legados ainda presentes em atividades)
    const macroFiltros = [...new Set([...macroConfig, ...this.bancoDados.map(x => x.macroCadeiaValor)])].filter(Boolean);
    const cadeiasFiltros = [...new Set([...cadeiasConfig, ...this.bancoDados.map(x => x.cadeiaValor)])].filter(Boolean);
    const equipesFiltros = [...new Set([...equipesConfig, ...this.bancoDados.map(x => x.equipe)])].filter(Boolean);

    const statusOpcoes = this.configuracoes.statusList || ['Não iniciado', 'Em Andamento', 'Em Revisão', 'Bloqueado', 'Concluído'];
    const prioridadesOpcoes = (this.configuracoes && Array.isArray(this.configuracoes.prioridades) && this.configuracoes.prioridades.length > 0)
      ? this.configuracoes.prioridades
      : (window.configuracoesPadrao?.prioridades || ['P0 - Crítica', 'P1 - Alta', 'P2 - Média', 'P3 - Baixa']);

    const setDropdownOptions = (id, optionsList, defaultText, selectedValue, preservarLegado = false) => {
      const el = document.getElementById(id);
      if (!el) return;

      const listaFinal = [...optionsList];
      // Se estiver editando uma atividade antiga cujo valor foi removido das configurações, mantém visível apenas para ela
      if (preservarLegado && selectedValue && !listaFinal.includes(selectedValue)) {
        listaFinal.push(selectedValue);
      }

      let html = defaultText ? `<option value="">${defaultText}</option>` : '';
      html += listaFinal.map(opt => {
        const isLegado = preservarLegado && !optionsList.includes(opt);
        const label = isLegado ? `${opt} (Descontinuado)` : opt;
        return `<option value="${this.escapeHtml(opt)}">${this.escapeHtml(label)}</option>`;
      }).join('');

      el.innerHTML = html;
      if (selectedValue && listaFinal.includes(selectedValue)) {
        el.value = selectedValue;
      }
    };

    const elFiltroPrio = document.getElementById('filtroPrioridade');
    if (elFiltroPrio) {
      const valAtual = elFiltroPrio.value;
      let html = '<option value="">Todas Prioridades</option><option value="P0_P1">P0 e P1 (Críticas)</option>';
      html += prioridadesOpcoes.map(p => `<option value="${this.escapeHtml(p)}">${this.escapeHtml(p)}</option>`).join('');
      elFiltroPrio.innerHTML = html;
      if (valAtual) elFiltroPrio.value = valAtual;
    }

    if (this.roadmapComponent) {
      this.roadmapComponent.popularDropdownPrioridadesRoadmap();
    }

    if (this.tabelaComponent) {
      this.tabelaComponent.popularDropdownStatus();
    }

    // Dropdowns de Filtro (mantêm valores legados para consulta e reclassificação)
    setDropdownOptions('filtroMacroCadeiaValor', macroFiltros, 'Todas Cadeias de Valor', document.getElementById('filtroMacroCadeiaValor')?.value);
    setDropdownOptions('filtroCadeiaValor', cadeiasFiltros, 'Todos Projetos', document.getElementById('filtroCadeiaValor')?.value);
    setDropdownOptions('filtroEquipe', equipesFiltros, 'Todas as Equipes', document.getElementById('filtroEquipe')?.value);
    setDropdownOptions('filtroStatus', statusOpcoes, 'Todos Status', document.getElementById('filtroStatus')?.value);

    setDropdownOptions('filtroMacroCadeiaRoadmap', macroFiltros, 'Todas Cadeias de Valor', document.getElementById('filtroMacroCadeiaRoadmap')?.value);
    setDropdownOptions('filtroFrenteRoadmap', cadeiasFiltros, 'Todas as Frentes', document.getElementById('filtroFrenteRoadmap')?.value);
    setDropdownOptions('filtroStatusRoadmap', statusOpcoes, 'Todos Status', document.getElementById('filtroStatusRoadmap')?.value);

    // Dropdowns da Aba Pendências
    setDropdownOptions('inputPendMacroCadeiaValor', macroConfig, '', document.getElementById('inputPendMacroCadeiaValor')?.value, true);
    setDropdownOptions('inputPendCadeiaValor', cadeiasConfig, '', document.getElementById('inputPendCadeiaValor')?.value, true);
    setDropdownOptions('inputPendStatus', statusOpcoes, '', document.getElementById('inputPendStatus')?.value || 'Não iniciado', true);
    setDropdownOptions('inputPendPrioridade', prioridadesOpcoes, '', document.getElementById('inputPendPrioridade')?.value || prioridadesOpcoes[0], true);

    const selInputPendArea = document.getElementById('inputPendArea');
    if (selInputPendArea) {
      const valAtual = selInputPendArea.value;
      selInputPendArea.innerHTML = '<option value="">Não informada</option>' +
        listaAreas.map(a => `<option value="${this.escapeHtml(a)}" ${a === valAtual ? 'selected' : ''}>${this.escapeHtml(a)}</option>`).join('');
    }

    // Dropdowns do Formulário (exibem APENAS as opções ativas nas Configurações)
    setDropdownOptions('inputPrioridade', prioridadesOpcoes, '', document.getElementById('inputPrioridade')?.value || prioridadesOpcoes[0], true);
    setDropdownOptions('inputMacroCadeiaValor', macroConfig, '', document.getElementById('inputMacroCadeiaValor')?.value, true);
    setDropdownOptions('inputCadeiaValor', cadeiasConfig, '', document.getElementById('inputCadeiaValor')?.value, true);
    setDropdownOptions('inputEquipe', equipesConfig, '', document.getElementById('inputEquipe')?.value, true);
    setDropdownOptions('inputStatus', statusOpcoes, '', document.getElementById('inputStatus')?.value || 'Não iniciado', true);
  }

  exibirToast(mensagem, tipo = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const cores = {
      sucesso: 'bg-white border-emerald-200 text-emerald-900 shadow-md',
      erro: 'bg-white border-rose-200 text-rose-900 shadow-md',
      info: 'bg-white border-slate-200 text-slate-800 shadow-md'
    };
    const icones = {
      sucesso: 'fa-circle-check text-emerald-600',
      erro: 'fa-triangle-exclamation text-rose-600',
      info: 'fa-circle-info text-slate-500'
    };

    toast.className = `${cores[tipo] || cores.info} border px-4 py-2 rounded-lg text-xs flex items-center gap-2.5 pointer-events-auto max-w-sm transition-all duration-300 transform`;
    toast.innerHTML = `
      <i class="fa-solid ${icones[tipo] || icones.info} text-sm"></i>
      <span class="flex-1 font-medium">${this.escapeHtml(mensagem)}</span>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-8px)';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  alternarVisaoPrincipal(visao) {
    this.visaoAtiva = visao;
    document.body.classList.toggle('modo-tabela-fixa', visao === 'atividades');

    const btnExec = document.getElementById('tabNavExecutivo');
    const btnAtiv = document.getElementById('tabNavAtividades');
    const btnRoad = document.getElementById('tabNavRoadmap');

    [
      { btn: btnExec, icon: 'fa-chart-pie' },
      { btn: btnAtiv, icon: 'fa-table-list' },
      { btn: btnRoad, icon: 'fa-timeline' }
    ].forEach(item => {
      if (item.btn) {
        item.btn.className = 'group relative py-2.5 px-3.5 text-xs font-medium flex items-center gap-2 border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition';
        const icon = item.btn.querySelector('i');
        if (icon) icon.className = `fa-solid ${item.icon} text-slate-400 group-hover:text-slate-600`;
      }
    });

    document.getElementById('visaoPainelExecutivo')?.classList.add('hidden');
    document.getElementById('visaoDetalheAtividades')?.classList.add('hidden');
    document.getElementById('visaoRoadmap')?.classList.add('hidden');

    if (visao === 'executivo') {
      if (btnExec) {
        btnExec.className = 'group relative py-2.5 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 border-emerald-600 text-emerald-700 transition';
        const icon = btnExec.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-chart-pie text-emerald-600';
      }
      document.getElementById('visaoPainelExecutivo')?.classList.remove('hidden');
      this.renderizarVisaoAtiva();
    } else if (visao === 'atividades') {
      if (btnAtiv) {
        btnAtiv.className = 'group relative py-2.5 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 border-emerald-600 text-emerald-700 transition';
        const icon = btnAtiv.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-table-list text-emerald-600';
      }
      document.getElementById('visaoDetalheAtividades')?.classList.remove('hidden');
      this.renderizarVisaoAtiva();
    } else if (visao === 'roadmap') {
      if (btnRoad) {
        btnRoad.className = 'group relative py-2.5 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 border-emerald-600 text-emerald-700 transition';
        const icon = btnRoad.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-timeline text-emerald-600';
      }
      document.getElementById('visaoRoadmap')?.classList.remove('hidden');
      this.renderizarVisaoAtiva();
      setTimeout(() => this.recentralizarHojeRoadmap(), 120);
    }

    this.eventBus?.emit('visao:alterada', { visao });
  }

  // --- Inicialização Geral do Sistema ---
  async init() {
    this.migrarStatusLegado();
    this.normalizarEtapasConfiguracao();
    this.atualizarListasDeFiltro();
    this._setValue('filtroStatus', '');
    this.configurarRedimensionamentoTabela();
    this.configurarRedimensionamentoRoadmap();
    this.atualizarGradeTemporalRoadmap();

    const formEl = document.getElementById('formRegistro');
    if (formEl && !formEl.dataset.draftBound) {
      formEl.dataset.draftBound = 'true';
      formEl.addEventListener('input', () => this.salvarRascunhoForm());
      formEl.addEventListener('change', () => this.salvarRascunhoForm());
    }

    const formPendEl = document.getElementById('formPendencia');
    if (formPendEl && !formPendEl.dataset.draftBound) {
      formPendEl.dataset.draftBound = 'true';
      formPendEl.addEventListener('input', () => this.salvarRascunhoForm());
      formPendEl.addEventListener('change', () => this.salvarRascunhoForm());
    }

    const gridBody = document.getElementById('colunaDireitaGrade');
    const gridHeader = document.getElementById('timelineHeaderContainer');
    const topScrollbar = document.getElementById('timelineTopScrollbar');

    if (gridBody && gridHeader) {
      let sincronizandoScroll = false;
      gridBody.addEventListener('scroll', () => {
        if (gridBody.scrollTop !== 0) gridBody.scrollTop = 0;
        if (sincronizandoScroll) return;
        sincronizandoScroll = true;
        requestAnimationFrame(() => {
          gridHeader.scrollLeft = gridBody.scrollLeft;
          if (topScrollbar) topScrollbar.scrollLeft = gridBody.scrollLeft;
          sincronizandoScroll = false;
        });
      });

      const scrollContainer = document.getElementById('roadmapBodyScroll');
      if (scrollContainer) {
        gridBody.addEventListener('wheel', (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            scrollContainer.scrollTop += e.deltaY;
          }
        }, { passive: true });
      }

      if (topScrollbar) {
        topScrollbar.addEventListener('scroll', () => {
          if (sincronizandoScroll) return;
          sincronizandoScroll = true;
          requestAnimationFrame(() => {
            gridBody.scrollLeft = topScrollbar.scrollLeft;
            gridHeader.scrollLeft = topScrollbar.scrollLeft;
            sincronizandoScroll = false;
          });
        });
      }
    }

    // Observa estado de autenticação do Firebase
    if (this.firebaseService && this.firebaseService.estaDisponivel()) {
      this.firebaseService.observarAutenticacao((user) => {
        if (user) {
          document.getElementById('modalLoginFirebase')?.classList.add('hidden');
          this.atualizarBadgeConexaoFirebase(user, true);
          this.iniciarSincronizacaoTempoReal();
        } else {
          this.atualizarBadgeConexaoFirebase(null);
          document.getElementById('modalLoginFirebase')?.classList.remove('hidden');
        }
      });
    } else {
      this.exibirToast('Configuração do Firebase ausente. Verifique firebaseConfig.js.', 'erro');
    }

    this.restaurarRascunhoForm();
  }

  // --- Delegações Declarativas para Submódulos ---
  _registrarDelegacoes(propComponente, definicoes) {
    definicoes.forEach((def) => {
      const nomeCtrl = Array.isArray(def) ? def[0] : def;
      const nomeComp = Array.isArray(def) ? def[1] : def;
      const temFallback = Array.isArray(def) && def.length >= 3;
      const fallback = temFallback ? def[2] : undefined;

      this[nomeCtrl] = (...args) => {
        const comp = this[propComponente];
        if (comp && typeof comp[nomeComp] === 'function') {
          return comp[nomeComp](...args);
        }
        return typeof fallback === 'function' ? fallback() : fallback;
      };
    });
  }

  _configurarDelegacoesSubmodulos() {
    this._registrarDelegacoes('atrasosComponent', [
      ['obterDadosAtividadesForaDoPrazo', 'obterDadosAtividadesForaDoPrazo', () => []],
      'abrirModalRelatorioAtrasos',
      ['verificarAtividadeForaDoPrazo', 'verificarAtividadeForaDoPrazo', false],
      'fecharModalRelatorioAtrasos',
      'irParaAtividadesForaDoPrazoAPartirDoModal',
      'baixarRelatorioAtrasosExcel'
    ]);

    this._registrarDelegacoes('tabelaComponent', [
      'configurarRedimensionamentoTabela',
      'salvarLargurasColunasTabela',
      'restaurarLargurasColunasTabela',
      'aplicarFiltrosComDebounce',
      'limparFiltros',
      'mudarItensPorPagina',
      'mudarPagina',
      'aplicarFiltros',
      'atualizarTabelaPaginada',
      'renderizarControlesPaginacao',
      'renderizarTabela',
      ['toggleStatusTabelaDropdown', 'toggleStatusDropdown'],
      ['fecharStatusTabelaDropdown', 'fecharStatusDropdown'],
      ['aoAlternarStatusTabela', 'aoAlternarStatus'],
      ['selecionarTodosStatusTabela', 'selecionarTodosStatus'],
      ['abrirModalConfigColunasReport', 'abrirModalConfigColunas'],
      ['fecharModalConfigColunasReport', 'fecharModalConfigColunas'],
      ['salvarConfigColunasReport', 'salvarConfigColunas'],
      ['marcarTodasColunasReport', 'marcarTodasColunas'],
      ['restaurarColunasPadraoReport', 'restaurarColunasPadrao'],
      ['exportarExcelReport', 'exportarExcel']
    ]);

    this._registrarDelegacoes('roadmapComponent', [
      'configurarRedimensionamentoRoadmap',
      'popularDropdownHorizonteAnos',
      'toggleHorizonteDropdown',
      'fecharHorizonteDropdown',
      'aoAlternarAnoHorizonte',
      'selecionarTodosAnosHorizonte',
      'alterarAgrupamentoRoadmap',
      'atualizarGradeTemporalRoadmap',
      'renderizarRoadmap',
      'recentralizarHojeRoadmap',
      'toggleExpandirEtapasRoadmap',
      ['obterListaAnosDisponiveis', 'obterListaAnosDisponiveis', () => [2025, 2026, 2027]],
      'togglePrioridadeRoadmapDropdown',
      'fecharPrioridadeRoadmapDropdown',
      'aoAlternarPrioridadeRoadmap',
      'selecionarTodasPrioridadesRoadmap'
    ]);

    this._registrarDelegacoes('executivoComponent', [
      'calcularKpis',
      'atualizarPainelExecutivo',
      'irParaAtividadesFiltradasP0P1',
      'irParaAtividadesForaDoPrazo',
      'selecionarStatusPainelInterativo',
      'irParaAtividadesFiltradasStatusAtual',
      'aoArrastarRadar',
      'aoSobreporArrasto',
      'aoEntrarArrasto',
      'aoSairArrasto',
      'aoFinalizarArrastoRadar',
      'aoSoltarRadar',
      'moverItemRadar',
      ['obterCorDotEtapa', 'obterCorDotEtapa', 'bg-slate-400'],
      ['obterCorBarraEtapa', 'obterCorBarraEtapa', 'bg-emerald-500']
    ]);

    this._registrarDelegacoes('modaisComponent', [
      'salvarRascunhoForm', 'limparRascunhoForm', 'restaurarRascunhoForm',
      'abrirPopupMesAno', 'fecharPopupMesAno', 'popularSelectAnoPicker',
      'selecionarAnoPicker', 'alterarAnoPicker', 'atualizarGradeMesesPicker',
      'selecionarMesNoPicker', 'limparMesAnoPicker', 'selecionarEsteMesPicker',
      'abrirModalConfiguracoes', 'fecharModalConfiguracoes', 'renderizarTagsConfiguracao',
      'adicionarAnoConfig', 'removerAnoConfig', 'renomearStatusConfig', 'moverStatus',
      'adicionarStatusConfig', 'removerStatusConfig', 'moverEtapa', 'removerEtapaConfig',
      'adicionarEtapaConfig', 'atualizarPesoEtapa', 'distribuirPesosEtapas',
      'adicionarCadeiaValorConfig', 'removerCadeiaValorConfig', 'adicionarCadeiaConfig',
      'removerCadeiaConfig', 'adicionarAreaConfig', 'removerAreaConfig',
      'adicionarSubetapaConfig', 'removerSubetapaConfig', 'adicionarEquipeConfig',
      'removerEquipeConfig', 'adicionarPrioridadeConfig', 'removerPrioridadeConfig',
      'salvarConfiguracoesForm',
      'abrirModalDetalhesId', 'fecharModalDetalhesId', 'filtrarEtapasDetalheModal', 'limparFiltrosEtapasDetalhe',
      'aoAlternarChecklistDetalhe',
      'abrirModalEdicaoEtapaIndividual', 'fecharModalEdicaoEtapaIndividual',
      'aoAlternarConclusaoModalEtapaRapida', 'salvarEdicaoEtapaIndividual',
      'aoMudarTipoDependenciaModalRapida', 'aoMudarAtividadeDependenciaModalRapida',
      'atualizarEstadoBotaoProximaEtapa', 'renderizarEtapasForm',
      'aoAlterarDataInicioEtapa', 'aoAlterarTituloEtapa', 'aoAlternarConclusaoEtapa',
      'aoAlterarNomeEtapa', 'aoAlterarDataProgramadaEtapa', 'aoAlterarDataReplanejadaEtapa', 'aoAlterarDataEntregaEtapa',
      'aoAlterarObsEtapa', 'aoAlterarPrioridadeEtapa', 'aoAlterarResponsavelEtapa',
      'aoAlterarTipoDependenciaEtapaForm', 'aoAlterarAtividadeDependenciaEtapaForm', 'aoAlterarEtapaDependenciaEtapaForm',
      'adicionarNovaEtapaSequencial', 'abrirModalForm', 'abrirModalEdicao',
      'removerEtapaSequencial', 'moverEtapaSequencial', 'recalcularProgressoPelasEtapas',
      'aplicarPesoEtapaAtual', 'fecharModalForm', 'alternarAbaForm', 'iniciarNovaPendenciaDoProjeto',
      'selecionarPendenciaVinculada', 'prepararNovaPendenciaVinculada', 'aoAlterarProjetoVinculadoPendencia',
      'salvarItemForm', 'salvarPendenciaForm',
      'renderizarChecklistPendenciaForm', 'adicionarItemChecklistPendencia',
      'aoAlternarItemChecklistPendencia', 'aoAlterarTituloItemChecklistPendencia',
      'removerItemChecklistPendencia',
      'confirmarExclusao', 'fecharModalExclusao', 'executarExclusao',
      'alternarAbaPreview', 'abrirModalPreviewExcel', 'renderizarConteudoPreviewExcel', 'fecharModalPreviewExcel'
    ]);

    this._registrarDelegacoes('visaoExecutivaComponent', [
      ['aoMudarDataInicioVisaoExecutiva', 'aoMudarDataInicio'],
      ['aoMudarDataFimVisaoExecutiva', 'aoMudarDataFim'],
      ['limparFiltroDatasVisaoExecutiva', 'limparFiltroDatasExec'],
      ['fecharModalVisaoExecutiva', 'fecharModal'],
      ['voltarParaSelecaoVisaoExecutiva', 'voltarParaSelecao'],
      ['aoAlternarCadeiaVisaoExecutiva', 'aoAlternarCadeia'],
      ['selecionarTodasCadeiasVisaoExecutiva', 'selecionarTodasCadeias'],
      ['selecionarModeloVisaoExecutiva', 'selecionarModelo'],
      ['mudarSlideVisaoExecutiva', 'mudarSlide'],
      ['mudarModeloDiretoVisaoExecutiva', 'mudarModeloDireto'],
      ['aoMudarFiltroMacroVisaoExecutiva', 'aoMudarFiltroMacro'],
      ['aoFiltrarBuscaFrentesVisaoExecutiva', 'aoFiltrarBuscaFrentes'],
      ['selecionarFrentesVisiveisVisaoExecutiva', 'selecionarFrentesVisiveis'],
      ['baixarApresentacaoVisaoExecutiva', 'baixarApresentacao']
    ]);

    this._registrarDelegacoes('atualizacaoMassaComponent', [
      ['abrirModalAtualizacaoMassa', 'abrirModal']
    ]);
  }

  abrirModalVisaoExecutiva() {
    if (!this.visaoExecutivaComponent && typeof window.VisaoExecutivaComponent === 'function') {
      this.visaoExecutivaComponent = new window.VisaoExecutivaComponent(this);
    }
    if (this.visaoExecutivaComponent) {
      this.visaoExecutivaComponent.abrirModal();
    } else {
      console.error('Classe VisaoExecutivaComponent não encontrada em window.');
    }
  }

  gerarVisaoExecutiva() {
    if (!this.visaoExecutivaComponent && typeof window.VisaoExecutivaComponent === 'function') {
      this.visaoExecutivaComponent = new window.VisaoExecutivaComponent(this);
    }
    if (this.visaoExecutivaComponent) {
      this.visaoExecutivaComponent.gerar();
    }
  }

}

window.AppController = AppController;