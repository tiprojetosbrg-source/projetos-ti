// js/controllers/components/visaoExecutivaComponent.js
class VisaoExecutivaComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.modeloSelecionado = 'modeloB';
    this.cadeiasSelecionadas = new Set();
    this.macrosSelecionadas = new Set();
    this.statusSelecionadosExec = new Set();
    this.filtroMacroCadeia = '';
    this.filtroBuscaFrente = '';
    this.filtroStatusExec = '';
    this.atividadesGanttSelecionadas = new Set();
    this.emModoApresentacao = false;
    this.abaSlideB = 1; // 1: Status Report (RAG), 2: Cronograma Gantt
    this.slideAtual = 0;
    this.incluirRiscosAtraso = false;
    this.riscosCustomizados = [];
    this.idRiscoEmEdicao = null;
    this.filtroDataInicioExec = '';
    this.filtroDataFimExec = '';
    this.etapasExpandidasGantt = new Set();

    // Chaves de armazenamento centralizadas em StorageUtils
    this.CHAVE_STORAGE_ENTREGA = window.STORAGE_KEYS?.EXEC_ENTREGA || 'brg_visao_executiva_entrega_customizada';
    this.CHAVE_STORAGE_PROXIMOS = window.STORAGE_KEYS?.EXEC_PROXIMOS || 'brg_visao_executiva_proximos_passos_customizados';
    this.CHAVE_STORAGE_ENTREGA_BULLETS = window.STORAGE_KEYS?.EXEC_ENTREGA_BULLETS || 'brg_visao_executiva_entrega_bullets_customizados';
    this.CHAVE_STORAGE_PROXIMOS_BULLETS = window.STORAGE_KEYS?.EXEC_PROXIMOS_BULLETS || 'brg_visao_executiva_proximos_bullets_customizados';
    this.CHAVE_STORAGE_OVERVIEW = window.STORAGE_KEYS?.EXEC_OVERVIEW || 'brg_visao_executiva_overview_customizado';
    this.overviewCustomizado = this.carregarOverviewSalvo();
    this.editandoOverview = false;
    this.entregaConsolidadaCustomizada = this.carregarEntregaSalva();
    this.proximosPassosCustomizados = this.carregarProximosPassosSalvos();
    this.entregaBulletsCustomizados = this.carregarEntregaBulletsSalvos();
    this.proximosBulletsCustomizados = this.carregarProximosBulletsSalvos();
    this.editandoEntregaConsolidada = false;
    this.editandoProximosPassos = false;
  }

  carregarEntregaSalva() {
    const salvo = window.StorageUtils?.getString(this.CHAVE_STORAGE_ENTREGA, null);
    return salvo && salvo.trim() !== '' ? salvo : null;
  }

  salvarEntregaNoStorage(texto) {
    window.StorageUtils?.setString(this.CHAVE_STORAGE_ENTREGA, texto);
  }

  carregarEntregaBulletsSalvos() {
    return window.StorageUtils ? window.StorageUtils.getJson(this.CHAVE_STORAGE_ENTREGA_BULLETS, null) : null;
  }

  salvarEntregaBulletsNoStorage(bulletsArray) {
    window.StorageUtils?.setJson(this.CHAVE_STORAGE_ENTREGA_BULLETS, bulletsArray);
  }

  carregarProximosPassosSalvos() {
    const salvo = window.StorageUtils?.getString(this.CHAVE_STORAGE_PROXIMOS, null);
    return salvo && salvo.trim() !== '' ? salvo : null;
  }

  salvarProximosPassosNoStorage(texto) {
    window.StorageUtils?.setString(this.CHAVE_STORAGE_PROXIMOS, texto);
  }

  carregarProximosBulletsSalvos() {
    return window.StorageUtils ? window.StorageUtils.getJson(this.CHAVE_STORAGE_PROXIMOS_BULLETS, null) : null;
  }

  salvarProximosBulletsNoStorage(bulletsArray) {
    window.StorageUtils?.setJson(this.CHAVE_STORAGE_PROXIMOS_BULLETS, bulletsArray);
  }

  abrirModal() {
    const modalEl = document.getElementById('modalVisaoExecutiva');
    if (!modalEl) {
      console.error('Elemento #modalVisaoExecutiva não encontrado no DOM.');
      return;
    }
    modalEl.classList.remove('hidden');
    this.emModoApresentacao = false;
    this.abaSlideB = 1;
    this.slideAtual = 0;
    this.filtroMacroCadeia = '';
    this.filtroBuscaFrente = '';
    this.filtroStatusExec = '';
    this.incluirRiscosAtraso = false;
    this.riscosCustomizados = [];
    this.idRiscoEmEdicao = null;
    this.editandoEntregaConsolidada = false;
    this.editandoProximosPassos = false;
    this.filtroDataInicioExec = '';
    this.filtroDataFimExec = '';
    this.editandoOverview = false;
    this.overviewCustomizado = this.carregarOverviewSalvo();

    // Esconde o botão de baixar no topo enquanto estiver na tela de seleção
    const btnTopo = document.getElementById('btnBaixarApresentacaoTopo');
    if (btnTopo) {
      btnTopo.classList.add('hidden');
      btnTopo.classList.remove('inline-flex');
    }

    try {
      this.entregaConsolidadaCustomizada = this.carregarEntregaSalva();
      this.proximosPassosCustomizados = this.carregarProximosPassosSalvos();
      const todasMacros = this.obterListaCadeiasDeValor() || [];
      this.macrosSelecionadas = new Set(todasMacros);
      const todosStatus = this.obterListaStatusConfigurados() || [];
      this.statusSelecionadosExec = new Set(todosStatus);
      const todasFrentes = this.obterListaTodasFrentes() || [];
      this.cadeiasSelecionadas = new Set(todasFrentes);
      this.atividadesGanttSelecionadas = new Set((this.ctrl?.bancoDados || []).map(x => String(x.id)));
      this.renderizarTelaSelecao();
    } catch (err) {
      console.error('Erro ao renderizar a seleção da Visão Executiva:', err);
    }
  }

  fecharModal() {
    document.getElementById('modalVisaoExecutiva')?.classList.add('hidden');
  }

  voltarParaSelecao() {
    this.emModoApresentacao = false;
    const btnTopo = document.getElementById('btnBaixarApresentacaoTopo');
    if (btnTopo) {
      btnTopo.classList.add('hidden');
      btnTopo.classList.remove('inline-flex');
    }
    this.renderizarTelaSelecao();
  }

  obterListaCadeiasDeValor() {
    const listaConfig = Array.isArray(this.ctrl?.configuracoes?.listaCadeiaValor)
      ? this.ctrl.configuracoes.listaCadeiaValor
      : ['Operações', 'Comercial', 'Financeiro', 'Tecnologia', 'Suprimentos'];
    const listaDados = (this.ctrl?.bancoDados || []).map(x => x.macroCadeiaValor).filter(Boolean);
    return [...new Set([...listaConfig, ...listaDados])].sort();
  }

  obterListaStatusConfigurados() {
    return (this.ctrl?.configuracoes?.statusList && this.ctrl.configuracoes.statusList.length > 0)
      ? this.ctrl.configuracoes.statusList
      : ['Não iniciado', 'Em Andamento', 'Em Revisão', 'Bloqueado', 'Concluído'];
  }

  obterListaTodasFrentes() {
    const frentesValidas = new Set(
      (this.ctrl?.bancoDados || [])
        .filter(item => {
          const s = String(this.ctrl.normalizarStatus(item.status) || '').toLowerCase();
          return !s.includes('backlog');
        })
        .map(x => x.cadeiaValor)
        .filter(Boolean)
    );
    return [...frentesValidas].sort();
  }

  _todasMacrosSelecionadas() {
    const todas = this.obterListaCadeiasDeValor();
    return todas.length > 0 && todas.every(m => this.macrosSelecionadas.has(m));
  }

  _macroPermitida(itemMacro) {
    if (this._todasMacrosSelecionadas()) return true;
    if (!this.macrosSelecionadas || this.macrosSelecionadas.size === 0) return false;
    const norm = String(itemMacro || '').trim().toLowerCase();
    for (const m of this.macrosSelecionadas) {
      if (String(m).trim().toLowerCase() === norm) return true;
    }
    return false;
  }

  _todosStatusSelecionados() {
    const todos = this.obterListaStatusConfigurados();
    return todos.length > 0 && todos.every(s => this.statusSelecionadosExec.has(s));
  }

  _statusPermitido(statusNorm) {
    if (this._todosStatusSelecionados()) return true;
    if (!this.statusSelecionadosExec || this.statusSelecionadosExec.size === 0) return false;
    const alvo = String(statusNorm || '').trim().toLowerCase();
    for (const st of this.statusSelecionadosExec) {
      const stNorm = String(this.ctrl.normalizarStatus(st) || '').trim().toLowerCase();
      if (stNorm === alvo) return true;
    }
    return false;
  }

  obterRotuloMacrosSelecionadas() {
    const todas = this.obterListaCadeiasDeValor();
    const sel = [...this.macrosSelecionadas];
    if (sel.length === 0) return 'Nenhuma Cadeia selecionada';
    if (todas.length > 0 && sel.length >= todas.length) return 'Portfólio Consolidado';
    if (sel.length === 1) return `Cadeia de Valor: ${sel[0]}`;
    if (sel.length <= 3) return `Cadeias de Valor: ${sel.join(', ')}`;
    return `Cadeias de Valor (${sel.length}): ${sel.slice(0, 2).join(', ')}...`;
  }

  obterRotuloStatusSelecionados() {
    const todos = this.obterListaStatusConfigurados();
    const sel = [...this.statusSelecionadosExec];
    if (sel.length === 0) return 'Nenhum';
    if (todos.length > 0 && sel.length >= todos.length) return 'Todos';
    if (sel.length <= 2) return sel.join(', ');
    return `${sel.length} selecionados`;
  }

  obterSlugArquivoMacros() {
    const todas = this.obterListaCadeiasDeValor();
    const sel = [...this.macrosSelecionadas];
    if (sel.length === 0 || (todas.length > 0 && sel.length >= todas.length)) {
      return 'Consolidado';
    }
    return sel.join('_').replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 45) || 'Consolidado';
  }

  obterFrentesPorMacro(macroNome) {
    const usarUnica = typeof macroNome === 'string' && macroNome.trim() !== '';
    const macroLimpa = usarUnica ? macroNome.trim().toLowerCase() : '';
    const frentesValidas = new Set(
      (this.ctrl?.bancoDados || [])
        .filter(item => {
          const s = String(this.ctrl.normalizarStatus(item.status) || '').toLowerCase();
          if (s.includes('backlog')) return false;
          if (usarUnica) {
            const itemMacro = String(item.macroCadeiaValor || '').trim().toLowerCase();
            if (itemMacro !== macroLimpa) return false;
          } else {
            if (!this._macroPermitida(item.macroCadeiaValor)) return false;
          }
          return true;
        })
        .map(x => x.cadeiaValor)
        .filter(Boolean)
    );
    return [...frentesValidas].sort();
  }

  obterFrentesFiltradas() {
    return this.obterFrentesPorMacro();
  }

  obterFrentesAtivasNaApresentacao() {
    const frentesDaMacro = this.obterFrentesPorMacro();
    if (!this.cadeiasSelecionadas || this.cadeiasSelecionadas.size === 0) {
      return [];
    }
    return frentesDaMacro.filter(f => this.cadeiasSelecionadas.has(f)).sort();
  }

  obterMacroDaFrente(frenteNome) {
    const item = (this.ctrl?.bancoDados || []).find(x => x.cadeiaValor === frenteNome && x.macroCadeiaValor);
    return item ? item.macroCadeiaValor : '';
  }

  obterQtdItensPorMacro(macroNome) {
    const macroLimpa = String(macroNome || '').trim().toLowerCase();
    return (this.ctrl?.bancoDados || []).filter(item => {
      const statusNorm = String(this.ctrl.normalizarStatus(item.status) || '').toLowerCase();
      if (statusNorm.includes('backlog')) return false;
      return String(item.macroCadeiaValor || '').trim().toLowerCase() === macroLimpa;
    }).length;
  }

  obterQtdItensPorStatus(statusNome) {
    const alvoNorm = String(this.ctrl.normalizarStatus(statusNome) || '').trim().toLowerCase();
    const frentesAtivas = new Set(this.obterFrentesAtivasNaApresentacao());
    return (this.ctrl?.bancoDados || []).filter(item => {
      const statusNorm = String(this.ctrl.normalizarStatus(item.status) || '').trim().toLowerCase();
      if (statusNorm.includes('backlog')) return false;
      if (!this._macroPermitida(item.macroCadeiaValor)) return false;
      if (frentesAtivas.size > 0 && !frentesAtivas.has(item.cadeiaValor)) return false;
      return statusNorm === alvoNorm;
    }).length;
  }

  obterEstiloDotStatusExec(status) {
    if (window.UiUtils) return window.UiUtils.obterEstiloDotStatus(status, s => this.ctrl.normalizarStatus(s)).dot;
    return 'bg-slate-400';
  }

  obterItensCadeia(cadeiaNome, ignorarStatus = false) {
    return (this.ctrl?.bancoDados || []).filter(item => {
      const statusNorm = String(this.ctrl.normalizarStatus(item.status) || '').toLowerCase();
      if (statusNorm.includes('backlog')) return false;
      if (!ignorarStatus && !this._statusPermitido(statusNorm)) return false;
      if (!this._macroPermitida(item.macroCadeiaValor)) return false;
      return item.cadeiaValor === cadeiaNome;
    });
  }

  // Se ignorarStatus for true, não filtra por status (utilizado no Slide 1)
  obterItensSelecionados(ignorarStatus = false) {
    const frentesAtivas = new Set(this.obterFrentesAtivasNaApresentacao());
    const dFiltroInicio = this.filtroDataInicioExec ? new Date(`${this.filtroDataInicioExec}T00:00:00`) : null;
    const dFiltroFim = this.filtroDataFimExec ? new Date(`${this.filtroDataFimExec}T23:59:59`) : null;

    return (this.ctrl?.bancoDados || []).filter(item => {
      const statusNorm = String(this.ctrl.normalizarStatus(item.status) || '').toLowerCase();
      if (statusNorm.includes('backlog')) return false;
      if (!ignorarStatus && !this._statusPermitido(statusNorm)) return false;
      if (!this._macroPermitida(item.macroCadeiaValor)) return false;
      if (!frentesAtivas.has(item.cadeiaValor)) return false;

      // Filtro de Período por Intersecção (considera tarefas ativas no intervalo)
      if (dFiltroInicio || dFiltroFim) {
        const extrairData = (valor, fimMes = false) => {
          if (!valor) return null;
          const s = String(valor).trim();
          if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
            const [a, m, d] = s.slice(0, 10).split('-').map(Number);
            return new Date(a, m - 1, d, fimMes ? 23 : 0, fimMes ? 59 : 0, fimMes ? 59 : 0);
          }
          if (/^\d{4}-\d{1,2}$/.test(s)) {
            const [a, m] = s.split('-').map(Number);
            const d = fimMes ? new Date(a, m, 0).getDate() : 1;
            return new Date(a, m - 1, d, fimMes ? 23 : 0, fimMes ? 59 : 0, fimMes ? 59 : 0);
          }
          const d = this.ctrl.parseData(s);
          return (d && !isNaN(d.getTime())) ? d : null;
        };

        const dIni = extrairData(item.prazoInicio, false) || extrairData(item.etapaDataInicio, false) || extrairData(item.prazo, false);
        const dFim = extrairData(item.prazo, true) || extrairData(item.conclusao, true) || dIni;

        if (!dIni && !dFim) return false;
        const inicioAtividade = dIni || dFim;
        const fimAtividade = dFim || dIni;

        // Regra de vigência ativa: o término da tarefa não pode ser anterior ao início do filtro,
        // nem seu início pode ser posterior ao fim do filtro.
        if (dFiltroInicio && fimAtividade < dFiltroInicio) return false;
        if (dFiltroFim && inicioAtividade > dFiltroFim) return false;
      }

      return true;
    });
  }

  alternarAtividadeGantt(idAtividade, checado) {
    const idStr = String(idAtividade);
    if (checado) {
      this.atividadesGanttSelecionadas.add(idStr);
    } else {
      this.atividadesGanttSelecionadas.delete(idStr);
    }

    const itens = this.obterItensSelecionados(false);

    // Atualiza o Slide 2
    const containerGantt = document.getElementById('slide2CronogramaGantt');
    if (containerGantt) {
      containerGantt.innerHTML = this.gerarHtmlGantt(itens);
    }

    // Sincroniza e reflete imediatamente no Slide 3
    const containerGanttDet = document.getElementById('slide3CronogramaGanttDetalhado');
    if (containerGanttDet) {
      containerGanttDet.innerHTML = this.gerarHtmlGanttDetalhado(itens);
    }
  }

  selecionarTodasAtividadesGantt(marcar) {
    const itens = this.obterItensSelecionados(false);
    if (marcar) {
      itens.forEach(it => this.atividadesGanttSelecionadas.add(String(it.id)));
    } else {
      itens.forEach(it => this.atividadesGanttSelecionadas.delete(String(it.id)));
    }

    // Atualiza o Slide 2
    const containerGantt = document.getElementById('slide2CronogramaGantt');
    if (containerGantt) {
      containerGantt.innerHTML = this.gerarHtmlGantt(itens);
    }

    // Sincroniza e reflete imediatamente no Slide 3
    const containerGanttDet = document.getElementById('slide3CronogramaGanttDetalhado');
    if (containerGanttDet) {
      containerGanttDet.innerHTML = this.gerarHtmlGanttDetalhado(itens);
    }
  }

    toggleExpandirEtapasGantt(idAtividade, event) {
      if (event) event.stopPropagation();
      const idStr = String(idAtividade);
      if (this.etapasExpandidasGantt.has(idStr)) {
        this.etapasExpandidasGantt.delete(idStr);
      } else {
        this.etapasExpandidasGantt.add(idStr);
      }
      const containerGanttDet = document.getElementById('slide3CronogramaGanttDetalhado');
      if (containerGanttDet) {
        containerGanttDet.innerHTML = this.gerarHtmlGanttDetalhado(this.obterItensSelecionados(false));
      }
    }

    toggleExpandirTodasEtapasGantt(expandir) {
      const itens = this.obterItensSelecionados(false);
      if (expandir) {
        itens.forEach(it => this.etapasExpandidasGantt.add(String(it.id)));
      } else {
        this.etapasExpandidasGantt.clear();
      }
      const containerGanttDet = document.getElementById('slide3CronogramaGanttDetalhado');
      if (containerGanttDet) {
        containerGanttDet.innerHTML = this.gerarHtmlGanttDetalhado(itens);
      }
    }

  alternarEdicaoEntregaConsolidada(abrir) {
    this.editandoEntregaConsolidada = abrir;
    this.renderizarApresentacao();
  }

  salvarEdicaoEntregaConsolidada(novoBulletsTexto) {
    const bulletsLimpos = String(novoBulletsTexto || '')
    .split('\n')
    .map(linha => linha.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean)
    .map(linha => {
      // Suporta formato "Titulo | Data" ou apenas texto direto
      if (linha.includes('|')) {
        const [titulo, data] = linha.split('|').map(p => p.trim());
        return { titulo, dataConclusao: data };
      }
      return { titulo: linha, dataConclusao: '' };
    });

    this.entregaBulletsCustomizados = bulletsLimpos;
    this.salvarEntregaBulletsNoStorage(bulletsLimpos);
    this.editandoEntregaConsolidada = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Entregas do período atualizadas!', 'sucesso');
  }

  salvarEdicaoProximosPassos(novoBulletsTexto) {
    const bulletsLimpos = String(novoBulletsTexto || '')
    .split('\n')
    .map(linha => linha.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean)
    .map(linha => {
      // Suporta formato "Titulo | Responsável / Data" ou apenas texto direto
      if (linha.includes('|')) {
        const [titulo, info] = linha.split('|').map(p => p.trim());
        return { titulo, responsavel: info, dataProgramada: '' };
      }
      return { titulo: linha, responsavel: '', dataProgramada: '' };
    });

    this.proximosBulletsCustomizados = bulletsLimpos;
    this.salvarProximosBulletsNoStorage(bulletsLimpos);
    this.editandoProximosPassos = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Próximos passos atualizados!', 'sucesso');
  }

  restaurarEntregaConsolidadaPadrao() {
    this.entregaConsolidadaCustomizada = null;
    this.entregaBulletsCustomizados = null;
    this.salvarEntregaNoStorage(null);
    this.salvarEntregaBulletsNoStorage(null);
    this.editandoEntregaConsolidada = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Entregas e bullets recalculados pelo sistema!', 'info');
  }

  alternarEdicaoProximosPassos(abrir) {
    this.editandoProximosPassos = abrir;
    this.renderizarApresentacao();
  }

  restaurarProximosPassosPadrao() {
    this.proximosPassosCustomizados = null;
    this.proximosBulletsCustomizados = null;
    this.salvarProximosPassosNoStorage(null);
    this.salvarProximosBulletsNoStorage(null);
    this.editandoProximosPassos = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Próximos passos recalculados pelo sistema!', 'info');
  }

  carregarOverviewSalvo() {
    const salvo = window.StorageUtils?.getString(this.CHAVE_STORAGE_OVERVIEW, null);
    return salvo && salvo.trim() !== '' ? salvo : null;
  }

  salvarOverviewNoStorage(texto) {
    window.StorageUtils?.setString(this.CHAVE_STORAGE_OVERVIEW, texto);
  }

  alternarEdicaoOverview(abrir) {
    this.editandoOverview = abrir;
    this.renderizarApresentacao();
  }

  salvarEdicaoOverview(novoTexto) {
    const textoLimpo = String(novoTexto || '').trim();
    if (!textoLimpo) {
      this.ctrl.exibirToast('O resumo executivo não pode ser vazio.', 'erro');
      return;
    }
    this.overviewCustomizado = textoLimpo;
    this.salvarOverviewNoStorage(textoLimpo);
    this.editandoOverview = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Resumo executivo atualizado com sucesso!', 'sucesso');
  }

  restaurarOverviewPadrao() {
    this.overviewCustomizado = null;
    this.salvarOverviewNoStorage(null);
    this.editandoOverview = false;
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Resumo executivo restaurado para o cálculo automático!', 'info');
  }

  alternarInclusaoAtrasos(checado) {
    this.incluirRiscosAtraso = checado;
    if (this.emModoApresentacao) {
      this.renderizarApresentacao();
    }
  }

  iniciarEdicaoRisco(riscoId) {
    const item = this.riscosCustomizados.find(r => String(r.id) === String(riscoId));
    if (!item) return;
    this.idRiscoEmEdicao = riscoId;
    const form = document.getElementById('formNovoRiscoExec');
    if (form) form.classList.remove('hidden');
    const selCat = document.getElementById('inputRiscoCategoria');
    const inputIni = document.getElementById('inputRiscoIniciativa');
    const inputMot = document.getElementById('inputRiscoMotivo');
    const selImp = document.getElementById('inputRiscoImpacto');
    const inputDataFinal = document.getElementById('inputRiscoDataFinal');
    const btnSalvar = document.getElementById('btnSalvarRiscoExec');
    const btnCancelar = document.getElementById('btnCancelarEdicaoRisco');
    if (selCat) selCat.value = item.categoria || 'Ponto de Atenção';
    if (inputIni) inputIni.value = item.iniciativa || '';
    if (inputMot) inputMot.value = item.motivo || '';
    if (selImp) selImp.value = item.impacto || 'Médio';
    if (inputDataFinal) {
      if (item.dataFinalOriginal) {
        inputDataFinal.value = item.dataFinalOriginal;
      } else if (item.prazo && /^\d{4}-\d{2}-\d{2}/.test(item.prazo)) {
        inputDataFinal.value = item.prazo;
      } else {
        const d = this.ctrl.parseData(item.prazo);
        if (d && !isNaN(d.getTime())) {
          const ano = d.getFullYear();
          const mes = String(d.getMonth() + 1).padStart(2, '0');
          const dia = String(d.getDate()).padStart(2, '0');
          inputDataFinal.value = `${ano}-${mes}-${dia}`;
        } else {
          inputDataFinal.value = '';
        }
      }
    }
    if (btnSalvar) {
      btnSalvar.innerText = 'Atualizar';
      btnSalvar.className = 'sm:col-span-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition';
    }
    if (btnCancelar) btnCancelar.classList.remove('hidden');
    inputIni?.focus();
  }

  cancelarEdicaoRisco() {
    this.idRiscoEmEdicao = null;
    this.limparFormularioRisco();
    const btnCancelar = document.getElementById('btnCancelarEdicaoRisco');
    if (btnCancelar) btnCancelar.classList.add('hidden');
    document.getElementById('formNovoRiscoExec')?.classList.add('hidden');
  }

  limparFormularioRisco() {
    const selCat = document.getElementById('inputRiscoCategoria');
    const inputIni = document.getElementById('inputRiscoIniciativa');
    const inputMot = document.getElementById('inputRiscoMotivo');
    const selImp = document.getElementById('inputRiscoImpacto');
    const inputDataFinal = document.getElementById('inputRiscoDataFinal');
    const btnSalvar = document.getElementById('btnSalvarRiscoExec');
    if (selCat) selCat.value = 'Ponto de Atenção';
    if (inputIni) inputIni.value = '';
    if (inputMot) inputMot.value = '';
    if (selImp) selImp.value = 'Médio';
    if (inputDataFinal) inputDataFinal.value = '';
    if (btnSalvar) {
      btnSalvar.innerText = 'Salvar';
      btnSalvar.className = 'sm:col-span-2 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs transition';
    }
  }

  salvarRiscoManual(categoria, iniciativa, motivo, impacto, dataFinal) {
    if (!motivo || !iniciativa) {
      this.ctrl.exibirToast('Informe ao menos o título e a descrição.', 'erro');
      return;
    }
    let prazoExibicao = '--';
    if (dataFinal) {
      prazoExibicao = this.ctrl.formatarDataBR(dataFinal);
    }
    const catFormatada = categoria || 'Ponto de Atenção';
    if (this.idRiscoEmEdicao) {
      const index = this.riscosCustomizados.findIndex(r => String(r.id) === String(this.idRiscoEmEdicao));
      if (index !== -1) {
        this.riscosCustomizados[index] = {
          ...this.riscosCustomizados[index],
          categoria: catFormatada,
          iniciativa,
          motivo,
          impacto: impacto || 'Médio',
          prazo: prazoExibicao,
          dataFinalOriginal: dataFinal || ''
        };
        this.ctrl.exibirToast(`${catFormatada} atualizado com sucesso!`, 'sucesso');
      }
      this.idRiscoEmEdicao = null;
    } else {
      const novoRisco = {
        id: `custom_${Date.now()}`,
        categoria: catFormatada,
        iniciativa,
        motivo,
        impacto: impacto || 'Médio',
        tipo: catFormatada.toUpperCase(),
        prazo: prazoExibicao,
        dataFinalOriginal: dataFinal || '',
        responsavel: 'Equipe'
      };
      this.riscosCustomizados.push(novoRisco);
      this.ctrl.exibirToast(`${catFormatada} adicionado!`, 'sucesso');
    }
    this.renderizarApresentacao();
  }

  removerRisco(identificador) {
    const idStr = String(identificador);
    this.riscosCustomizados = this.riscosCustomizados.filter(r => String(r.id) !== idStr);
    if (String(this.idRiscoEmEdicao) === idStr) {
      this.idRiscoEmEdicao = null;
    }
    this.renderizarApresentacao();
    this.ctrl.exibirToast('Item removido.', 'info');
  }

  aoMudarFiltroMacro(novoValor) {
    this.filtroMacroCadeia = novoValor;
    if (!novoValor) {
      this.macrosSelecionadas = new Set(this.obterListaCadeiasDeValor());
    } else {
      this.macrosSelecionadas = new Set([novoValor]);
    }
    const frentesDaMacro = this.obterFrentesPorMacro();
    this.cadeiasSelecionadas = new Set(frentesDaMacro);
    this.renderizarTelaSelecao();
  }

  aoAlternarMacro(macroNome, checado) {
    if (checado) {
      this.macrosSelecionadas.add(macroNome);
      const frentesDestaMacro = this.obterFrentesPorMacro(macroNome);
      frentesDestaMacro.forEach(f => this.cadeiasSelecionadas.add(f));
    } else {
      this.macrosSelecionadas.delete(macroNome);
      const frentesAindaValidas = new Set(this.obterFrentesPorMacro());
      for (const f of [...this.cadeiasSelecionadas]) {
        if (!frentesAindaValidas.has(f)) {
          this.cadeiasSelecionadas.delete(f);
        }
      }
    }
    this.renderizarTelaSelecao();
  }

  selecionarTodasMacros(marcar) {
    if (marcar) {
      this.macrosSelecionadas = new Set(this.obterListaCadeiasDeValor());
      this.cadeiasSelecionadas = new Set(this.obterFrentesPorMacro());
    } else {
      this.macrosSelecionadas.clear();
      this.cadeiasSelecionadas.clear();
    }
    this.renderizarTelaSelecao();
  }

  _atualizarApresentacaoAposFiltroStatus() {
    if (this.emModoApresentacao) {
      const lblStatusRapido = document.getElementById('lblStatusRapidoExec');
      if (lblStatusRapido) lblStatusRapido.innerText = this.obterRotuloStatusSelecionados();
      const containerGantt = document.getElementById('slide2CronogramaGantt');
      if (containerGantt) {
        containerGantt.innerHTML = this.gerarHtmlGantt(this.obterItensSelecionados(false));
      }
      const containerGanttDet = document.getElementById('slide3CronogramaGanttDetalhado');
      if (containerGanttDet) {
        containerGanttDet.innerHTML = this.gerarHtmlGanttDetalhado(this.obterItensSelecionados(false));
      }
    } else {
      this.renderizarTelaSelecao();
    }
  }

  aoMudarFiltroStatus(novoStatus) {
    this.filtroStatusExec = novoStatus;
    if (!novoStatus) {
      this.statusSelecionadosExec = new Set(this.obterListaStatusConfigurados());
    } else {
      this.statusSelecionadosExec = new Set([novoStatus]);
    }
    this._atualizarApresentacaoAposFiltroStatus();
  }

  aoAlternarStatusExec(statusNome, checado) {
    if (checado) {
      this.statusSelecionadosExec.add(statusNome);
    } else {
      this.statusSelecionadosExec.delete(statusNome);
    }
    this._atualizarApresentacaoAposFiltroStatus();
  }

  selecionarTodosStatusExec(marcar) {
    if (marcar) {
      this.statusSelecionadosExec = new Set(this.obterListaStatusConfigurados());
    } else {
      this.statusSelecionadosExec.clear();
    }
    if (this.emModoApresentacao) {
      document.querySelectorAll('.chk-status-rapido-exec').forEach(chk => {
        chk.checked = marcar;
      });
    }
    this._atualizarApresentacaoAposFiltroStatus();
  }

  toggleDropdownStatusRapidoExec(event) {
    if (event) event.stopPropagation();
    document.getElementById('dropdownStatusRapidoExec')?.classList.toggle('hidden');
  }

  aoMudarDataInicio(valor) {
    this.filtroDataInicioExec = valor || '';
    this.renderizarTelaSelecao();
  }

  aoMudarDataFim(valor) {
    this.filtroDataFimExec = valor || '';
    this.renderizarTelaSelecao();
  }

  limparFiltroDatasExec() {
    this.filtroDataInicioExec = '';
    this.filtroDataFimExec = '';
    this.renderizarTelaSelecao();
  }

  aoFiltrarBuscaFrentes(termo) {
    this.filtroBuscaFrente = termo;
    this.renderizarTelaSelecao();
    const input = document.getElementById('inputBuscaFrenteVisaoExecutiva');
    if (input) {
      input.focus();
      input.selectionStart = input.selectionEnd = input.value.length;
    }
  }

  aoAlternarCadeia(cadeiaNome, checado) {
    if (checado) {
      this.cadeiasSelecionadas.add(cadeiaNome);
    } else {
      this.cadeiasSelecionadas.delete(cadeiaNome);
    }
    this.renderizarTelaSelecao();
  }

  selecionarFrentesVisiveis(marcar) {
    const visiveis = this.obterFrentesFiltradas();
    visiveis.forEach(f => {
      if (marcar) {
        this.cadeiasSelecionadas.add(f);
      } else {
        this.cadeiasSelecionadas.delete(f);
      }
    });
    this.renderizarTelaSelecao();
  }

  selecionarTodasCadeias(marcar) {
    if (marcar) {
      this.cadeiasSelecionadas = new Set(this.obterFrentesPorMacro());
    } else {
      this.cadeiasSelecionadas.clear();
    }
    this.renderizarTelaSelecao();
  }

  selecionarModelo(modelo) {
    this.modeloSelecionado = modelo;
    this.renderizarTelaSelecao();
  }

  gerar() {
    try {
      if (!this.macrosSelecionadas || this.macrosSelecionadas.size === 0) {
        if (this.ctrl && typeof this.ctrl.exibirToast === 'function') {
          this.ctrl.exibirToast('Selecione ao menos uma Cadeia de Valor para gerar a visão.', 'info');
        }
        return;
      }
      const frentesAtivas = this.obterFrentesAtivasNaApresentacao();
      if (!frentesAtivas || frentesAtivas.length === 0) {
        if (this.ctrl && typeof this.ctrl.exibirToast === 'function') {
          this.ctrl.exibirToast('Selecione ao menos uma frente do portfólio para gerar a visão.', 'info');
        }
        return;
      }

      const itensIniciais = this.obterItensSelecionados(true);
      this.atividadesGanttSelecionadas = new Set(itensIniciais.map(x => String(x.id)));

      this.emModoApresentacao = true;
      this.abaSlideB = 1;
      this.slideAtual = 0;

      // Exibe o botão de download no topo do modal
      const btnTopo = document.getElementById('btnBaixarApresentacaoTopo');
      if (btnTopo) {
        btnTopo.classList.remove('hidden');
        btnTopo.classList.add('inline-flex');
      }

      this.renderizarApresentacao();
    } catch (err) {
      console.error('Erro crítico ao gerar a Visão Executiva:', err);
      if (this.ctrl && typeof this.ctrl.exibirToast === 'function') {
        this.ctrl.exibirToast('Erro ao processar dados da apresentação.', 'erro');
      }
    }
  }

  alternarAbaSlideB(numAba) {
    this.abaSlideB = numAba;
    const slide1 = document.getElementById('slide1StatusReport');
    const slide2 = document.getElementById('slide2CronogramaGantt');
    const slide3 = document.getElementById('slide3CronogramaGanttDetalhado');
    
    const btnAba1 = document.getElementById('btnAbaSlideB1');
    const btnAba2 = document.getElementById('btnAbaSlideB2');
    const btnAba3 = document.getElementById('btnAbaSlideB3');

    // Oculta todos os slides
    slide1?.classList.add('hidden');
    slide2?.classList.add('hidden');
    slide3?.classList.add('hidden');

    // Reseta classes dos botões
    const btnClassInativo = 'px-3 py-1 rounded-md font-semibold transition cursor-pointer text-slate-600 hover:text-slate-900';
    const btnClassAtivo = 'px-3 py-1 rounded-md font-semibold transition cursor-pointer bg-slate-900 text-white shadow-xs';

    if (btnAba1) btnAba1.className = btnClassInativo;
    if (btnAba2) btnAba2.className = btnClassInativo;
    if (btnAba3) btnAba3.className = btnClassInativo;

    // Ativa o slide correspondente
    if (numAba === 1) {
      slide1?.classList.remove('hidden');
      if (btnAba1) btnAba1.className = btnClassAtivo;
    } else if (numAba === 2) {
      slide2?.classList.remove('hidden');
      if (btnAba2) btnAba2.className = btnClassAtivo;
    } else if (numAba === 3) {
      slide3?.classList.remove('hidden');
      if (btnAba3) btnAba3.className = btnClassAtivo;
      // Garante que o Slide 3 seja renderizado
      if (slide3 && (!slide3.innerHTML || slide3.innerHTML.trim() === '')) {
        slide3.innerHTML = this.gerarHtmlGanttDetalhado(this.obterItensSelecionados(false));
      }
    }
  }

  renderizarApresentacao() {
    const container = document.getElementById('conteudoCorpoVisaoExecutiva');
    const headerSub = document.getElementById('subtituloModalVisaoExecutiva');
    if (!container) return;
    this.renderizarModeloStatusReport(container, headerSub);
  }

  // --- Delegações para Renderizadores e Serviço PDF ---
  calcularSpiItem(item, dataCorte = new Date()) {
    return window.VisaoExecutivaSlidesRenderer.calcularSpiItem.call(this, item, dataCorte);
  }

  calcularMetricas(itens) {
    return window.VisaoExecutivaSlidesRenderer.calcularMetricas.call(this, itens);
  }

  renderizarTelaSelecao() {
    return window.VisaoExecutivaSlidesRenderer.renderizarTelaSelecao.call(this);
  }

  renderizarModeloStatusReport(container, headerSub) {
    return window.VisaoExecutivaSlidesRenderer.renderizarModeloStatusReport.call(this, container, headerSub);
  }

  renderizarModeloSlides(container, headerSub) {
    return window.VisaoExecutivaSlidesRenderer.renderizarModeloSlides.call(this, container, headerSub);
  }

  gerarHtmlGantt(itens) {
    return window.VisaoExecutivaGanttRenderer.gerarHtmlGantt.call(this, itens);
  }

  gerarHtmlGanttDetalhado(itens) {
    return window.VisaoExecutivaGanttRenderer.gerarHtmlGanttDetalhado.call(this, itens);
  }

  baixarApresentacao() {
    this.abrirPreviaApresentacao();
  }

  abrirPreviaApresentacao() {
    return window.VisaoExecutivaPdfService.abrirPreviaApresentacao.call(this);
  }

  imprimirPrevia() {
    return window.VisaoExecutivaPdfService.imprimirPrevia.call(this);
  }

  async executarDownloadDiretoPdf() {
    return window.VisaoExecutivaPdfService.executarDownloadDiretoPdf.call(this);
  }

  mudarSlide(delta) {
    const frentes = this.obterFrentesAtivasNaApresentacao();
    const novo = this.slideAtual + delta;
    if (novo >= 0 && novo < frentes.length) {
      this.slideAtual = novo;
      this.renderizarApresentacao();
    }
  }
}

window.VisaoExecutivaComponent = VisaoExecutivaComponent;