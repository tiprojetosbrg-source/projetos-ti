// js/controllers/components/atividadeFormComponent.js
class AtividadeFormComponent {
  constructor(controller) {
    this.ctrl = controller;
    // IDs 100% independentes por aba: Projeto e Pendência nunca compartilham o mesmo ID
    this.projetoEditandoId = null;
    this.pendenciaEditandoId = null;
    this.projetoVinculadoId = null;
    this.idSugeridoProjeto = null;
    this.idSugeridoPendencia = null;
    this._salvandoForm = false;
    this.etapasFormAtual = [];
    this.checklistPendenciaFormAtual = [];
    this.abaFormAtiva = 'projeto';
  }

  // Ponte retrocompatível para código externo que consulte editandoId
  get editandoId() {
    return this.abaFormAtiva === 'pendencia' ? this.pendenciaEditandoId : this.projetoEditandoId;
  }

  set editandoId(val) {
    if (this.abaFormAtiva === 'pendencia') {
      this.pendenciaEditandoId = val;
    } else {
      this.projetoEditandoId = val;
    }
  }

  _normalizarId(id) {
    return window.DataUtils ? window.DataUtils.normalizarId(id) : String(id || '').trim();
  }

  _obterProjetoPorId(id) {
    const idNorm = this._normalizarId(id);
    if (!idNorm) return null;
    return (this.ctrl.bancoDados || []).find(
      x => this._normalizarId(x.id) === idNorm && x.tipo !== 'Pendência'
    ) || null;
  }

  _obterPendenciasVinculadas(projetoId) {
    const idNorm = this._normalizarId(projetoId);
    if (!idNorm) return [];
    return (this.ctrl.bancoDados || []).filter(
      x => x.tipo === 'Pendência' && this._normalizarId(x.projetoId) === idNorm
    );
  }

  _gerarOpcoesSubetapas(valorSelecionado = '') {
    return window.UiUtils ? window.UiUtils.gerarOpcoesSubetapas(this.ctrl.configuracoes, valorSelecionado) : '';
  }

  // ================= CONTROLE DE SESSÃO / RASCUNHO =================
  salvarRascunhoForm() {
    const modal = document.getElementById('modalFormulario');
    if (!modal || modal.classList.contains('hidden')) return;
    try {
      const rascunho = {
        projetoEditandoId: this.projetoEditandoId,
        pendenciaEditandoId: this.pendenciaEditandoId,
        projetoVinculadoId: this.projetoVinculadoId,
        abaFormAtiva: this.abaFormAtiva || 'projeto',
        modalAberto: true,
        timestamp: Date.now(),
        dados: {
          id: document.getElementById('inputId')?.value || '',
          titulo: document.getElementById('inputTitulo')?.value || '',
          macroCadeiaValor: document.getElementById('inputMacroCadeiaValor')?.value || '',
          cadeiaValor: document.getElementById('inputCadeiaValor')?.value || '',
          area: document.getElementById('inputArea')?.value || '',
          equipe: document.getElementById('inputEquipe')?.value || '',
          status: document.getElementById('inputStatus')?.value || '',
          responsavel: document.getElementById('inputResponsavel')?.value || '',
          prioridade: document.getElementById('inputPrioridade')?.value || '',
          prazoInicio: document.getElementById('inputPrazoInicio')?.value || '',
          prazo: document.getElementById('inputPrazo')?.value || '',
          conclusao: document.getElementById('inputConclusao')?.value || '',
          progresso: document.getElementById('inputProgresso')?.value || '0',
          liderTechProtheus: document.getElementById('inputLiderProtheus')?.value || '',
          liderTechWebtrade: document.getElementById('inputLiderWebtrade')?.value || '',
          desenvolvedor: document.getElementById('inputDesenvolvedor')?.value || '',
          etapasFormAtual: this.etapasFormAtual
        },
        dadosPendencia: {
          id: document.getElementById('inputPendId')?.value || '',
          projetoId: document.getElementById('inputPendProjetoId')?.value || this.projetoVinculadoId || '',
          titulo: document.getElementById('inputPendTitulo')?.value || '',
          macroCadeiaValor: document.getElementById('inputPendMacroCadeiaValor')?.value || '',
          cadeiaValor: document.getElementById('inputPendCadeiaValor')?.value || '',
          area: document.getElementById('inputPendArea')?.value || '',
          status: document.getElementById('inputPendStatus')?.value || '',
          responsavel: document.getElementById('inputPendResponsavel')?.value || '',
          prioridade: document.getElementById('inputPendPrioridade')?.value || '',
          dataProgramada: document.getElementById('inputPendDataProgramada')?.value || '',
          dataFinal: document.getElementById('inputPendDataFinal')?.value || '',
          checklistPendencia: this.checklistPendenciaFormAtual || [],
          observacoes: document.getElementById('inputPendObservacoes')?.value || ''
        }
      };
      window.StorageUtils ? window.StorageUtils.setSessionJson(window.STORAGE_KEYS.FORM_RASCUNHO, rascunho) : sessionStorage.setItem('brg_formulario_rascunho', JSON.stringify(rascunho));
    } catch (e) {
      console.warn('Erro ao salvar rascunho:', e);
    }
  }

  limparRascunhoForm() {
    try {
      window.StorageUtils ? window.StorageUtils.removeSession(window.STORAGE_KEYS.FORM_RASCUNHO) : sessionStorage.removeItem('brg_formulario_rascunho');
    } catch (e) {}
  }

  restaurarRascunhoForm() {
    try {
      const rascunho = window.StorageUtils ? window.StorageUtils.getSessionJson(window.STORAGE_KEYS.FORM_RASCUNHO, null) : JSON.parse(sessionStorage.getItem('brg_formulario_rascunho') || 'null');
      if (!rascunho || !rascunho.modalAberto || !rascunho.dados) return;

      this.projetoEditandoId = rascunho.projetoEditandoId ? this._normalizarId(rascunho.projetoEditandoId) : null;
      this.pendenciaEditandoId = rascunho.pendenciaEditandoId ? this._normalizarId(rascunho.pendenciaEditandoId) : null;
      this.projetoVinculadoId = rascunho.projetoVinculadoId ? this._normalizarId(rascunho.projetoVinculadoId) : null;

      // Retrocompatibilidade com rascunhos salvos antes da separação de IDs
      if (!this.projetoEditandoId && !this.pendenciaEditandoId && rascunho.editandoId) {
        const legacyId = this._normalizarId(rascunho.editandoId);
        const itemLegado = (this.ctrl.bancoDados || []).find(x => this._normalizarId(x.id) === legacyId);
        if (itemLegado && itemLegado.tipo === 'Pendência') {
          this.pendenciaEditandoId = legacyId;
          this.projetoVinculadoId = itemLegado.projetoId ? this._normalizarId(itemLegado.projetoId) : null;
        } else {
          this.projetoEditandoId = legacyId;
          this.projetoVinculadoId = legacyId;
        }
      }

      // Garante que projetoEditandoId e pendenciaEditandoId jamais apontem para o mesmo ID
      if (this.projetoEditandoId && this.pendenciaEditandoId && this.projetoEditandoId === this.pendenciaEditandoId) {
        this.pendenciaEditandoId = null;
      }

      this.ctrl.atualizarListasDeFiltro();
      this.ctrl._setValue('inputId', rascunho.dados.id);
      this.ctrl._setValue('inputTitulo', rascunho.dados.titulo);
      this.ctrl._setValue('inputMacroCadeiaValor', rascunho.dados.macroCadeiaValor);
      this.ctrl._setValue('inputCadeiaValor', rascunho.dados.cadeiaValor);
      this.ctrl._setValue('inputArea', rascunho.dados.area || '');
      this.ctrl._setValue('inputEquipe', rascunho.dados.equipe);
      this.ctrl._setValue('inputStatus', rascunho.dados.status);
      this.atualizarObrigatoriedadeDatasPorStatus();
      this.ctrl._setValue('inputResponsavel', rascunho.dados.responsavel);
      this.ctrl._setValue('inputPrioridade', rascunho.dados.prioridade);
      this.ctrl._setValue('inputPrazoInicio', rascunho.dados.prazoInicio);
      this.ctrl._setValue('inputPrazo', rascunho.dados.prazo);
      this.ctrl._setValue('inputConclusao', rascunho.dados.conclusao);
      this.ctrl._setValue('inputProgresso', rascunho.dados.progresso);
      this.ctrl._setValue('inputLiderProtheus', rascunho.dados.liderTechProtheus);
      this.ctrl._setValue('inputLiderWebtrade', rascunho.dados.liderTechWebtrade);
      this.ctrl._setValue('inputDesenvolvedor', rascunho.dados.desenvolvedor);
      this.etapasFormAtual = Array.isArray(rascunho.dados.etapasFormAtual) && rascunho.dados.etapasFormAtual.length > 0
        ? rascunho.dados.etapasFormAtual
        : [];
      if (this.projetoEditandoId || !this.pendenciaEditandoId) {
        this.renderizarEtapasForm();
      }

      if (rascunho.dadosPendencia) {
        this.ctrl._setValue('inputPendId', rascunho.dadosPendencia.id || this.pendenciaEditandoId || '');
        this.ctrl._setValue('inputPendTitulo', rascunho.dadosPendencia.titulo || '');
        this.ctrl._setValue('inputPendMacroCadeiaValor', rascunho.dadosPendencia.macroCadeiaValor || '');
        this.ctrl._setValue('inputPendCadeiaValor', rascunho.dadosPendencia.cadeiaValor || '');
        this.ctrl._setValue('inputPendArea', rascunho.dadosPendencia.area || '');
        this.ctrl._setValue('inputPendStatus', rascunho.dadosPendencia.status || 'Não iniciado');
        this.ctrl._setValue('inputPendResponsavel', rascunho.dadosPendencia.responsavel || '');
        this.ctrl._setValue('inputPendPrioridade', rascunho.dadosPendencia.prioridade || 'P1 - Alta');
        this.ctrl._setValue('inputPendDataProgramada', rascunho.dadosPendencia.dataProgramada || '');
        this.ctrl._setValue('inputPendDataFinal', rascunho.dadosPendencia.dataFinal || '');
        this.ctrl._setValue('inputPendObservacoes', rascunho.dadosPendencia.observacoes || '');
        this.checklistPendenciaFormAtual = Array.isArray(rascunho.dadosPendencia.checklistPendencia)
          ? rascunho.dadosPendencia.checklistPendencia
          : [];
        this.renderizarChecklistPendenciaForm();
      }

      const abaRestaurada = rascunho.abaFormAtiva === 'pendencia' ? 'pendencia' : 'projeto';
      this.alternarAbaForm(abaRestaurada, false);
      this._renderizarPainelVinculoPendencia();
      this._atualizarTituloModal();
      document.getElementById('modalFormulario')?.classList.remove('hidden');
      this.ctrl.exibirToast('Rascunho em edição restaurado após atualização da página.', 'info');
    } catch (e) {
      console.warn('Erro ao restaurar rascunho:', e);
    }
  }

  // ================= SUPORTE A DEPENDÊNCIAS NO MODAL GERAL =================
  aoAlterarTipoDependenciaEtapaForm(index, tipo) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dependenciaTipo = tipo;
    if (!tipo) {
      this.etapasFormAtual[index].dependenciaAtividadeId = '';
      this.etapasFormAtual[index].dependenciaEtapaNome = '';
    } else if (!this.etapasFormAtual[index].dependenciaAtividadeId) {
      const ativIdAtual = document.getElementById('inputId')?.value || '';
      this.etapasFormAtual[index].dependenciaAtividadeId = ativIdAtual;
    }
    this.renderizarEtapasForm();
    this.salvarRascunhoForm();
  }

  aoAlterarAtividadeDependenciaEtapaForm(index, atividadeId) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dependenciaAtividadeId = atividadeId;
    this.etapasFormAtual[index].dependenciaEtapaNome = '';
    this.renderizarEtapasForm();
    this.salvarRascunhoForm();
  }

  aoAlterarEtapaDependenciaEtapaForm(index, etapaNome) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dependenciaEtapaNome = etapaNome;
    this.salvarRascunhoForm();
  }

  // ================= FORMULÁRIO DE ATIVIDADES =================
  atualizarEstadoBotaoProximaEtapa() {
    const btnTopo = document.getElementById('btnAdicionarProximaEtapa');
    const btnFixo = document.getElementById('btnAdicionarProximaEtapaFixo');
    const alerta = document.getElementById('alertaBloqueioProximaEtapa');

    const totalEtapas = this.etapasFormAtual.length;
    const ultimaEtapa = this.etapasFormAtual[totalEtapas - 1];
    const temTitulo = Boolean(ultimaEtapa && ultimaEtapa.titulo && String(ultimaEtapa.titulo).trim() !== '');
    const podeAdicionarProxima = Boolean(ultimaEtapa && (ultimaEtapa.concluida || temTitulo));
    if (btnTopo) {
      btnTopo.disabled = !podeAdicionarProxima;
      btnTopo.className = podeAdicionarProxima
        ? 'px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer'
        : 'px-3 py-1.5 rounded-lg bg-slate-200 text-slate-400 font-medium text-[11px] transition flex items-center gap-1.5 cursor-not-allowed';
    }
    if (btnFixo) {
      btnFixo.disabled = !podeAdicionarProxima;
      btnFixo.className = podeAdicionarProxima
        ? 'px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-semibold text-xs transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer'
        : 'px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 font-medium text-xs transition flex items-center gap-1.5 cursor-not-allowed';
    }
    alerta?.classList.toggle('hidden', podeAdicionarProxima || totalEtapas === 0);
  }

  renderizarEtapasForm() {
    const container = document.getElementById('containerEtapasSequenciais');
    if (!container) return;
    if (this.etapasFormAtual.length === 0) {
      const primeiraEtapaNome = this.ctrl.configuracoes.etapas[0] ? this.ctrl.configuracoes.etapas[0].nome : 'Dev';
      const hojeISO = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
      this.etapasFormAtual.push({
        id: Date.now(),
        titulo: '',
        nome: primeiraEtapaNome,
        prioridade: '',
        responsavel: '',
        dependenciaTipo: '',
        dependenciaAtividadeId: '',
        dependenciaEtapaNome: '',
        dataInicio: hojeISO,
        dataProgramada: hojeISO,
        dataReplanejada: '',
        dataEntrega: '',
        concluida: false,
        obs: ''
      });
    }
    const totalEtapas = this.etapasFormAtual.length;
    this.atualizarEstadoBotaoProximaEtapa();
    container.innerHTML = this.etapasFormAtual.map((et, index) => {
      const prioridadeEtapa = et.prioridade || '';
      const isCritica = prioridadeEtapa.includes('P0') || prioridadeEtapa.includes('P1');
      const optionsHtml = this.ctrl.configuracoes.etapas.map(cfgEt => `
        <option value="${this.ctrl.escapeHtml(cfgEt.nome)}" ${cfgEt.nome === et.nome ? 'selected' : ''}>
          ${this.ctrl.escapeHtml(cfgEt.nome)} (${cfgEt.peso}%)
        </option>
      `).join('');

      const depTipo = et.dependenciaTipo || '';
      const depAtivId = et.dependenciaAtividadeId || '';
      const depEtapaNome = et.dependenciaEtapaNome || '';
      const ativAtualId = document.getElementById('inputId')?.value || '';

      const optionsAtividadesDep = (this.ctrl.bancoDados || []).map(b => `
        <option value="${this.ctrl.escapeAttrJs(b.id)}" ${String(b.id).trim() === String(depAtivId || ativAtualId).trim() ? 'selected' : ''}>
          #${this.ctrl.escapeHtml(b.id)} - ${this.ctrl.escapeHtml(b.titulo)}
        </option>
      `).join('');

      let optionsEtapasDep = '';
      const idAlvo = depAtivId || ativAtualId;
      if (idAlvo) {
        const itemDep = (this.ctrl.bancoDados || []).find(b => String(b.id).trim() === String(idAlvo).trim());
        const etsDep = itemDep?.etapasCiclo && Array.isArray(itemDep.etapasCiclo) ? itemDep.etapasCiclo : [];
        optionsEtapasDep = etsDep.map(eDep => `
          <option value="${this.ctrl.escapeAttrJs(eDep.nome)}" ${eDep.nome === depEtapaNome ? 'selected' : ''}>
            ${this.ctrl.escapeHtml(eDep.nome)}${eDep.titulo ? ' — ' + this.ctrl.escapeHtml(eDep.titulo) : ''}
          </option>
        `).join('');
      }

      return `
        <div class="bg-white border ${isCritica ? 'border-rose-200 ring-1 ring-rose-100' : (et.concluida ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200')} rounded-xl p-3 sm:p-3.5 space-y-3 shadow-2xs transition text-left">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div class="flex items-center gap-2">
              <span class="w-6 h-6 rounded-lg ${et.concluida ? 'bg-emerald-600 text-white' : (isCritica ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white')} text-[11px] font-bold flex items-center justify-center shadow-2xs">
                ${index + 1}
              </span>
              <span class="font-semibold text-slate-800 text-xs">Etapa ${index + 1}</span>
              ${isCritica ? '<span class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>Etapa Crítica</span>' : ''}
              ${(!et.concluida && et.dataReplanejada) ? '<span class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1" title="Etapa com Dt Replanejada conta como atraso"><i class="fa-solid fa-clock-rotate-left text-[9px]"></i>Replanejada (Atraso)</span>' : ''}
              ${et.concluida ? '<span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">Concluída</span>' : ''}
            </div>
            <div class="flex items-center gap-2">
              <div class="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 shadow-2xs">
                <button
                  type="button"
                  onclick="app.moverEtapaSequencial(${index}, -1)"
                  ${index === 0 ? 'disabled' : ''}
                  class="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white rounded transition disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                  title="Mover etapa para cima (priorizar)"
                >
                  <i class="fa-solid fa-arrow-up text-[10px]"></i>
                </button>
                <button
                  type="button"
                  onclick="app.moverEtapaSequencial(${index}, 1)"
                  ${index === totalEtapas - 1 ? 'disabled' : ''}
                  class="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-white rounded transition disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                  title="Mover etapa para baixo"
                >
                  <i class="fa-solid fa-arrow-down text-[10px]"></i>
                </button>
              </div>
              <label class="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer transition select-none">
                <input
                  type="checkbox"
                  ${et.concluida ? 'checked' : ''}
                  onchange="app.aoAlternarConclusaoEtapa(${index}, this.checked)"
                  class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                >
                <span class="text-[11px] font-semibold ${et.concluida ? 'text-emerald-800' : 'text-slate-600'}">
                  ${et.concluida ? 'Etapa Concluída' : 'Marcar Concluída'}
                </span>
              </label>
              ${totalEtapas > 1 ? `
                <button
                  type="button"
                  onclick="app.removerEtapaSequencial(${index})"
                  class="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition text-xs"
                  title="Remover etapa"
                >
                  <i class="fa-solid fa-trash-can text-xs"></i>
                </button>
              ` : ''}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div class="sm:col-span-3">
              <label class="block text-slate-600 font-medium text-[11px] mb-1 flex items-center justify-between">
                <span>Título da Etapa</span>
                <span class="text-slate-400 text-[10px] font-normal">Opcional</span>
              </label>
              <input
                type="text"
                value="${this.ctrl.escapeHtml(et.titulo || '')}"
                oninput="app.aoAlterarTituloEtapa(${index}, this.value)"
                placeholder="Ex: Levantamento de requisitos..."
                class="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 text-xs shadow-2xs font-medium"
              >
            </div>
            <div class="sm:col-span-3">
              <label class="block text-slate-600 font-medium text-[11px] mb-1">Macro Etapas</label>
              <select
                onchange="app.aoAlterarNomeEtapa(${index}, this.value)"
                class="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 font-medium text-xs cursor-pointer shadow-2xs"
              >
                ${optionsHtml}
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-slate-600 font-medium text-[11px] mb-1">Subetapa</label>
              <select
                onchange="app.modaisComponent.aoAlterarSubetapaEtapa(${index}, this.value)"
                class="w-full px-2 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 font-medium text-xs cursor-pointer shadow-2xs"
              >
                ${this._gerarOpcoesSubetapas(et.subetapa || '')}
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-slate-600 font-medium text-[11px] mb-1 flex items-center justify-between">
                <span>Prioridade</span>
                ${isCritica ? '<span class="text-rose-600 text-[10px] font-bold">!</span>' : ''}
              </label>
              <select
                onchange="app.aoAlterarPrioridadeEtapa(${index}, this.value)"
                class="w-full px-2 py-1.5 border ${isCritica ? 'border-rose-300 bg-rose-50/40 text-rose-900 font-bold' : 'border-slate-200 bg-white text-slate-800 font-medium'} rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 text-xs cursor-pointer shadow-2xs transition"
              >
                <option value="" ${!prioridadeEtapa ? 'selected' : ''}>Sel...</option>
                ${(this.ctrl.configuracoes.prioridades || ['P0 - Crítica', 'P1 - Alta', 'P2 - Média', 'P3 - Baixa']).map(pr => {
                  const cod = pr.split(' ')[0];
                  const sel = prioridadeEtapa.toLowerCase() === pr.toLowerCase() || (prioridadeEtapa && prioridadeEtapa.includes(cod));
                  return `<option value="${this.ctrl.escapeHtml(pr)}" ${sel ? 'selected' : ''}>${this.ctrl.escapeHtml(cod)}</option>`;
                }).join('')}
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-slate-600 font-medium text-[11px] mb-1">Responsável</label>
              <input
                type="text"
                value="${this.ctrl.escapeHtml(et.responsavel || '')}"
                oninput="app.aoAlterarResponsavelEtapa(${index}, this.value)"
                placeholder="Ex: Carlos / Dev"
                class="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 text-xs shadow-2xs font-medium"
              >
            </div>
          </div>

          <!-- BLOCO DE DEPENDÊNCIAS -->
          <div class="bg-slate-50 border border-slate-200/70 p-2.5 rounded-lg space-y-2">
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div class="sm:col-span-4">
                <label class="block text-slate-500 font-medium text-[10px] mb-0.5">Vínculo de Dependência</label>
                <select 
                  onchange="app.aoAlterarTipoDependenciaEtapaForm(${index}, this.value)"
                  class="w-full px-2 py-1 border border-slate-200 rounded text-xs bg-white text-slate-800 cursor-pointer"
                >
                  <option value="" ${!depTipo ? 'selected' : ''}>Nenhuma (Independente)</option>
                  <option value="PREDECESSORA" ${depTipo === 'PREDECESSORA' ? 'selected' : ''}>Predecessora (Depende de)</option>
                  <option value="ANTECESSORA" ${depTipo === 'ANTECESSORA' ? 'selected' : ''}>Antecessora (Libera)</option>
                </select>
              </div>
              ${depTipo ? `
                <div class="sm:col-span-4">
                  <label class="block text-slate-500 font-medium text-[10px] mb-0.5">Demanda Relacionada</label>
                  <select 
                    onchange="app.aoAlterarAtividadeDependenciaEtapaForm(${index}, this.value)"
                    class="w-full px-2 py-1 border border-slate-200 rounded text-xs bg-white text-slate-800 cursor-pointer"
                  >
                    <option value="">Selecione...</option>
                    ${optionsAtividadesDep}
                  </select>
                </div>
                <div class="sm:col-span-4">
                  <label class="block text-slate-500 font-medium text-[10px] mb-0.5">Etapa Relacionada</label>
                  <select 
                    onchange="app.aoAlterarEtapaDependenciaEtapaForm(${index}, this.value)"
                    class="w-full px-2 py-1 border border-slate-200 rounded text-xs bg-white text-slate-800 cursor-pointer"
                  >
                    <option value="">Selecione a etapa...</option>
                    ${optionsEtapasDep}
                  </select>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- LINHA DE DATAS -->
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-0.5">
            <div>
              <label class="block text-slate-600 font-medium text-[11px] mb-1">Data Início</label>
              <input
                type="date"
                value="${et.dataInicio || ''}"
                onchange="app.aoAlterarDataInicioEtapa(${index}, this.value)"
                class="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 font-mono text-[11px] shadow-2xs"
              >
            </div>
            <div>
              <label class="block text-slate-600 font-medium text-[11px] mb-1">Data Programada</label>
              <input
                type="date"
                value="${et.dataProgramada || ''}"
                onchange="app.aoAlterarDataProgramadaEtapa(${index}, this.value)"
                class="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 font-mono text-[11px] shadow-2xs"
              >
            </div>
            <div>
              <label class="block text-rose-700 font-medium text-[11px] mb-1 flex items-center justify-between" title="Se preenchida, a etapa constará como em atraso mesmo sendo replanejada">
                <span>Dt Replanejada</span>
                ${et.dataReplanejada ? '<span class="text-rose-600 text-[9px] font-bold">Atraso</span>' : '<span class="text-slate-400 text-[9px] font-normal">Opcional</span>'}
              </label>
              <input
                type="date"
                value="${et.dataReplanejada || ''}"
                onchange="app.aoAlterarDataReplanejadaEtapa(${index}, this.value)"
                title="Preencher Dt Replanejada sinaliza atraso nesta etapa"
                class="w-full px-2.5 py-1.5 border ${et.dataReplanejada ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white'} rounded-lg outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-slate-800 font-mono text-[11px] shadow-2xs"
              >
            </div>
            <div>
              <label class="block text-slate-600 font-medium text-[11px] mb-1 flex items-center justify-between">
                <span>Data Entrega</span>
                ${et.concluida && !et.dataEntrega ? '<span class="text-rose-600 text-[10px] font-bold">Obrigatória</span>' : ''}
              </label>
              <input
                type="date"
                value="${et.dataEntrega || ''}"
                onchange="app.aoAlterarDataEntregaEtapa(${index}, this.value)"
                class="w-full px-2.5 py-1.5 border ${et.concluida && !et.dataEntrega ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'} rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 font-mono text-[11px] shadow-2xs"
              >
            </div>
          </div>
          <div>
            <label class="block text-slate-600 font-medium text-[11px] mb-1">Observações da etapa</label>
            <textarea
              rows="2"
              maxlength="500"
              oninput="app.aoAlterarObsEtapa(${index}, this.value)"
              placeholder="Observações / dependências desta etapa..."
              class="w-full px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white text-slate-800 text-xs shadow-2xs resize-y leading-relaxed"
            >${this.ctrl.escapeHtml(et.obs || '')}</textarea>
          </div>
        </div>
      `;
    }).join('');
  }

  aoAlterarPrioridadeEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].prioridade = valor;
    this.renderizarEtapasForm();
    this.salvarRascunhoForm();
  }

  aoAlterarResponsavelEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].responsavel = valor;
    this.salvarRascunhoForm();
  }

  aoAlterarDataInicioEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dataInicio = valor;
    this.salvarRascunhoForm();
  }

  aoAlterarTituloEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].titulo = valor;
    if (index === this.etapasFormAtual.length - 1) {
      this.atualizarEstadoBotaoProximaEtapa();
    }
    this.salvarRascunhoForm();
  }

  aoAlternarConclusaoEtapa(index, estaConcluida) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].concluida = estaConcluida;
    if (estaConcluida && !this.etapasFormAtual[index].dataEntrega) {
      this.etapasFormAtual[index].dataEntrega = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
    }
    this.recalcularProgressoPelasEtapas();
    this.renderizarEtapasForm();
    this.salvarRascunhoForm();
  }

  aoAlterarNomeEtapa(index, novoNome) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].nome = novoNome;
    this.recalcularProgressoPelasEtapas();
    this.salvarRascunhoForm();
  }

  aoAlterarSubetapaEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].subetapa = valor;
    this.salvarRascunhoForm();
  }

  aoAlterarDataProgramadaEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dataProgramada = valor;
    this.salvarRascunhoForm();
  }

  aoAlterarDataReplanejadaEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dataReplanejada = valor;
    this.renderizarEtapasForm();
    this.salvarRascunhoForm();
  }

  aoAlterarDataEntregaEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].dataEntrega = valor;
    if (valor && !this.etapasFormAtual[index].concluida) {
      this.etapasFormAtual[index].concluida = true;
      this.recalcularProgressoPelasEtapas();
      this.renderizarEtapasForm();
    }
    this.salvarRascunhoForm();
  }

  aoAlterarObsEtapa(index, valor) {
    if (!this.etapasFormAtual[index]) return;
    this.etapasFormAtual[index].obs = valor.slice(0, 500);
    this.salvarRascunhoForm();
  }

  adicionarNovaEtapaSequencial() {
    const total = this.etapasFormAtual.length;
    const ultima = this.etapasFormAtual[total - 1];
    const temTitulo = Boolean(ultima && ultima.titulo && String(ultima.titulo).trim() !== '');
    if (ultima && !ultima.concluida && !temTitulo) {
      this.ctrl.exibirToast('Informe o título da etapa ou conclua a fase anterior para prosseguir.', 'info');
      return;
    }
    let proximaEtapaNome = this.ctrl.configuracoes.etapas[0]?.nome || 'Dev';
    if (ultima) {
      const idxAtualConfig = this.ctrl.configuracoes.etapas.findIndex(e => e.nome.toLowerCase() === ultima.nome.toLowerCase());
      if (idxAtualConfig !== -1 && idxAtualConfig + 1 < this.ctrl.configuracoes.etapas.length) {
        proximaEtapaNome = this.ctrl.configuracoes.etapas[idxAtualConfig + 1].nome;
      }
    }
    const dataHoje = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
    const dataInicioSugerida = (ultima && ultima.dataEntrega) ? ultima.dataEntrega : dataHoje;
    this.etapasFormAtual.push({
      id: Date.now(),
      titulo: '',
      nome: proximaEtapaNome,
      subetapa: '',
      prioridade: '',
      responsavel: '',
      dataInicio: dataInicioSugerida,
      dataProgramada: dataInicioSugerida,
      dataReplanejada: '',
      dataEntrega: '',
      concluida: false,
      obs: ''
    });
    this.renderizarEtapasForm();
    this.recalcularProgressoPelasEtapas();
    this.salvarRascunhoForm();
    this.ctrl.exibirToast(`Etapa "${proximaEtapaNome}" adicionada!`, 'sucesso');
  }

  _isStatusBacklog(status) {
    const norm = String(status || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[\s\-_]+/g, '');
    return norm.includes('backlog');
  }

  atualizarObrigatoriedadeDatasPorStatus(statusVal) {
    const statusAtual = statusVal !== undefined
      ? statusVal
      : (document.getElementById('inputStatus')?.value || '');
    const isBacklog = this._isStatusBacklog(statusAtual);

    const inputIni = document.getElementById('inputPrazoInicio');
    const inputPrazo = document.getElementById('inputPrazo');

    if (inputIni) inputIni.required = !isBacklog;
    if (inputPrazo) inputPrazo.required = !isBacklog;
  }
  
  _popularSelectProjetosVinculados(valorSelecionado = '') {
    const sel = document.getElementById('inputPendProjetoId');
    if (!sel) return;
    const alvo = this._normalizarId(valorSelecionado);
    const projetos = (this.ctrl.bancoDados || []).filter(x => x.tipo !== 'Pendência');

    let html = '<option value="">Sem vínculo direto a um projeto específico</option>';
    html += projetos.map(p => {
      const pId = this._normalizarId(p.id);
      const frente = p.cadeiaValor ? ` (${p.cadeiaValor})` : '';
      return `<option value="${this.ctrl.escapeHtml(pId)}">#${this.ctrl.escapeHtml(pId)} — ${this.ctrl.escapeHtml(p.titulo || 'Projeto sem título')}${this.ctrl.escapeHtml(frente)}</option>`;
    }).join('');

    sel.innerHTML = html;
    if (alvo && projetos.some(p => this._normalizarId(p.id) === alvo)) {
      sel.value = alvo;
    } else {
      sel.value = '';
    }
  }

  _atualizarTituloModal() {
    if (this.abaFormAtiva === 'pendencia') {
      if (this.pendenciaEditandoId) {
        this.ctrl._setText('modalTitulo', `Editar Pendência (${this.pendenciaEditandoId})`);
      } else if (this.projetoVinculadoId) {
        this.ctrl._setText('modalTitulo', `Nova Pendência — Projeto #${this.projetoVinculadoId}`);
      } else {
        this.ctrl._setText('modalTitulo', 'Cadastrar Pendência');
      }
    } else {
      if (this.projetoEditandoId) {
        this.ctrl._setText('modalTitulo', `Editar Projeto (${this.projetoEditandoId})`);
      } else {
        this.ctrl._setText('modalTitulo', 'Cadastrar Atividade');
      }
    }
  }

  _renderizarPainelVinculoPendencia() {
    const projId = this._normalizarId(this.projetoVinculadoId || '');
    const projRef = projId ? this._obterProjetoPorId(projId) : null;
    const pendenciasVinculadas = projId ? this._obterPendenciasVinculadas(projId) : [];

    this._popularSelectProjetosVinculados(projId);

    // Badges nas abas e cabeçalho
    const badgeProjTab = document.getElementById('badgeTabProjetoId');
    if (badgeProjTab) {
      const idProjExibir = this.projetoEditandoId || '';
      badgeProjTab.innerText = idProjExibir ? `#${idProjExibir}` : '';
      badgeProjTab.classList.toggle('hidden', !idProjExibir);
    }

    const badgePendTab = document.getElementById('badgeTabPendenciasCount');
    if (badgePendTab) {
      const qtd = pendenciasVinculadas.length;
      badgePendTab.innerText = String(qtd);
      badgePendTab.classList.toggle('hidden', qtd === 0);
    }

    const badgeVinculoHeader = document.getElementById('badgeVinculoModalHeader');
    const textoVinculoHeader = document.getElementById('textoVinculoModalHeader');
    if (badgeVinculoHeader && textoVinculoHeader) {
      const temVinculo = Boolean(projRef);
      badgeVinculoHeader.classList.toggle('hidden', !temVinculo);
      badgeVinculoHeader.classList.toggle('inline-flex', temVinculo);
      if (temVinculo) {
        const qtd = pendenciasVinculadas.length;
        const labelQtd = qtd === 1 ? '1 pendência' : `${qtd} pendências`;
        textoVinculoHeader.innerText = `Projeto #${projRef.id} ↔ ${labelQtd}`;
      }
    }

    // Modo da aba Pendência (Nova vs Editando)
    const badgeModo = document.getElementById('badgeModoPendenciaForm');
    if (badgeModo) {
      if (this.pendenciaEditandoId) {
        badgeModo.innerText = `Editando Pendência #${this.pendenciaEditandoId}`;
        badgeModo.className = 'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900';
      } else {
        badgeModo.innerText = 'Nova Pendência';
        badgeModo.className = 'text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800';
      }
    }

    const btnTextoSalvar = document.getElementById('btnTextoSalvarPendencia');
    if (btnTextoSalvar) {
      btnTextoSalvar.innerText = this.pendenciaEditandoId
        ? `Atualizar Pendência (#${this.pendenciaEditandoId})`
        : 'Salvar Nova Pendência';
    }

    // Lista clicável de pendências vinculadas ao Projeto
    const wrapLista = document.getElementById('wrapListaPendenciasVinculadas');
    const containerLista = document.getElementById('listaPendenciasVinculadasProjeto');
    const contadorLista = document.getElementById('contadorListaPendenciasVinculadas');
    if (wrapLista && containerLista) {
      if (!projId || pendenciasVinculadas.length === 0) {
        wrapLista.classList.add('hidden');
        containerLista.innerHTML = '';
      } else {
        wrapLista.classList.remove('hidden');
        if (contadorLista) contadorLista.innerText = String(pendenciasVinculadas.length);
        const ativaId = this._normalizarId(this.pendenciaEditandoId || '');
        containerLista.innerHTML = pendenciasVinculadas.map(p => {
          const pId = this._normalizarId(p.id);
          const isAtiva = ativaId !== '' && pId === ativaId;
          const statusNorm = this.ctrl.normalizarStatus(p.status);
          const isConc = statusNorm === 'Concluído';
          const cls = isAtiva
            ? 'bg-amber-600 text-white border-amber-700 font-semibold shadow-xs'
            : (isConc
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/70');
          return `
            <button
              type="button"
              onclick="app.selecionarPendenciaVinculada('${this.ctrl.escapeAttrJs(pId)}')"
              class="px-2.5 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer max-w-full ${cls}"
              title="${this.ctrl.escapeHtml(p.titulo)} — ${this.ctrl.escapeHtml(statusNorm)} (${p.progresso || 0}%)"
            >
              <span class="font-mono text-[10px] opacity-85">#${this.ctrl.escapeHtml(pId)}</span>
              <span class="truncate max-w-[200px]">${this.ctrl.escapeHtml(p.titulo)}</span>
              <span class="font-mono text-[9px] px-1 rounded ${isAtiva ? 'bg-amber-700/80 text-amber-50' : 'bg-slate-100 text-slate-600'}">${p.progresso || 0}%</span>
            </button>
          `;
        }).join('');
      }
    }
  }

  _carregarDadosProjetoNoForm(item) {
    if (!item) return;
    const idNorm = this._normalizarId(item.id);
    this.ctrl.recalcularProgressoItem(item);
    this.projetoEditandoId = idNorm;
    this.idSugeridoProjeto = null;

    const macroPadrao = (this.ctrl.configuracoes.listaCadeiaValor && this.ctrl.configuracoes.listaCadeiaValor[0]) || '';
    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;

    this.ctrl._setValue('inputId', item.id);
    this.ctrl._setValue('inputTitulo', item.titulo);
    this._selecionarValorComFallback('inputMacroCadeiaValor', item.macroCadeiaValor, macroPadrao);
    this._selecionarValorComFallback('inputCadeiaValor', item.cadeiaValor, '');
    this._selecionarValorComFallback('inputArea', item.area, '');
    this._selecionarValorComFallback('inputEquipe', item.equipe, (this.ctrl.configuracoes.equipes && this.ctrl.configuracoes.equipes[0]) || '');
    this._selecionarValorComFallback('inputPrioridade', item.prioridade, 'P1 - Alta');
    this._selecionarValorComFallback('inputStatus', this.ctrl.normalizarStatus(item.status), 'Não iniciado');
    this.atualizarObrigatoriedadeDatasPorStatus();
    this.ctrl._setValue('inputResponsavel', item.responsavel);
    this.ctrl._setValue('inputLiderProtheus', item.liderTechProtheus || '');
    this.ctrl._setValue('inputLiderWebtrade', item.liderTechWebtrade || '');
    this.ctrl._setValue('inputDesenvolvedor', item.desenvolvedor || '');

    this.ctrl._setValue('inputPrazoInicio', normalizarData(item.prazoInicio || item.etapaInicio || ''));
    this.ctrl._setValue('inputPrazo', normalizarData(item.prazo || ''));
    this.ctrl._setValue('inputConclusao', normalizarData(item.conclusao || ''));
    this.ctrl._setValue('inputProgresso', item.progresso);

    if (item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0) {
      this.etapasFormAtual = JSON.parse(JSON.stringify(item.etapasCiclo)).map(et => ({
        ...et,
        titulo: et.titulo || '',
        prioridade: et.prioridade || '',
        responsavel: et.responsavel || '',
        dataInicio: et.dataInicio || et.dataProgramada || '',
        dataReplanejada: et.dataReplanejada || ''
      }));
    } else {
      this.etapasFormAtual = [{
        id: Date.now(),
        titulo: '',
        nome: item.etapa || (this.ctrl.configuracoes.etapas?.[0]?.nome || 'Dev'),
        prioridade: '',
        responsavel: item.responsavel || '',
        dataInicio: item.dataInicio || item.etapaInicio || '',
        dataProgramada: item.etapaInicio || '',
        dataReplanejada: item.etapaReplanejada || '',
        dataEntrega: item.etapaFim || '',
        concluida: Boolean(item.etapaFim || this.ctrl.normalizarStatus(item.status) === 'Concluído'),
        obs: item.etapaObs || ''
      }];
    }
    this.renderizarEtapasForm();
  }

  _carregarDadosPendenciaNoForm(pendItem) {
    if (!pendItem) return;
    const idNorm = this._normalizarId(pendItem.id);
    this.ctrl.recalcularProgressoItem(pendItem);
    this.pendenciaEditandoId = idNorm;
    this.idSugeridoPendencia = null;

    const macroPadrao = (this.ctrl.configuracoes.listaCadeiaValor && this.ctrl.configuracoes.listaCadeiaValor[0]) || '';
    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;

    this.ctrl._setValue('inputPendId', pendItem.id);
    this.ctrl._setValue('inputPendTitulo', pendItem.titulo || '');
    this._selecionarValorComFallback('inputPendMacroCadeiaValor', pendItem.macroCadeiaValor, macroPadrao);
    this._selecionarValorComFallback('inputPendCadeiaValor', pendItem.cadeiaValor, '');
    this._selecionarValorComFallback('inputPendArea', pendItem.area, '');
    this._selecionarValorComFallback('inputPendStatus', this.ctrl.normalizarStatus(pendItem.status), 'Não iniciado');
    this.ctrl._setValue('inputPendResponsavel', pendItem.responsavel || '');
    this._selecionarValorComFallback('inputPendPrioridade', pendItem.prioridade, 'P1 - Alta');
    this.ctrl._setValue('inputPendDataProgramada', normalizarData(pendItem.prazo || ''));
    this.ctrl._setValue('inputPendDataFinal', normalizarData(pendItem.conclusao || ''));
    this.ctrl._setValue('inputPendObservacoes', pendItem.observacoes || '');
    this.ctrl._setValue('inputNovoItemChecklistPend', '');
    this.checklistPendenciaFormAtual = Array.isArray(pendItem.checklistPendencia)
      ? JSON.parse(JSON.stringify(pendItem.checklistPendencia)).map((c, idx) => ({
          id: c.id || (Date.now() + idx),
          titulo: c.titulo || '',
          concluida: Boolean(c.concluida)
        }))
      : [];
    this.renderizarChecklistPendenciaForm();
  }

  _resetarCamposPendenciaForm(projetoReferencia = null) {
    const hojeISO = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
    const macroPadrao = (this.ctrl.configuracoes.listaCadeiaValor && this.ctrl.configuracoes.listaCadeiaValor[0]) || 'Operações';
    const frentePadrao = (this.ctrl.configuracoes.cadeiasValor && this.ctrl.configuracoes.cadeiasValor[0]) || '';
    const prioPadrao = (this.ctrl.configuracoes.prioridades && this.ctrl.configuracoes.prioridades.includes('P1 - Alta'))
      ? 'P1 - Alta'
      : ((this.ctrl.configuracoes.prioridades && this.ctrl.configuracoes.prioridades[0]) || 'P1 - Alta');

    this.pendenciaEditandoId = null;
    const novoIdPend = this.ctrl.gerarProximoId();
    this.idSugeridoPendencia = novoIdPend;

    this.ctrl._setValue('inputPendId', novoIdPend);
    this.ctrl._setValue('inputPendTitulo', '');
    this._selecionarValorComFallback('inputPendMacroCadeiaValor', projetoReferencia?.macroCadeiaValor || macroPadrao, macroPadrao);
    this._selecionarValorComFallback('inputPendCadeiaValor', projetoReferencia?.cadeiaValor || frentePadrao, frentePadrao);
    this._selecionarValorComFallback('inputPendArea', projetoReferencia?.area || '', '');
    this._selecionarValorComFallback('inputPendStatus', 'Não iniciado', 'Não iniciado');
    this.ctrl._setValue('inputPendResponsavel', '');
    this._selecionarValorComFallback('inputPendPrioridade', projetoReferencia?.prioridade || prioPadrao, prioPadrao);
    this.ctrl._setValue('inputPendDataProgramada', hojeISO);
    this.ctrl._setValue('inputPendDataFinal', '');
    this.ctrl._setValue('inputPendObservacoes', '');
    this.ctrl._setValue('inputNovoItemChecklistPend', '');
    this.checklistPendenciaFormAtual = [];
    this.renderizarChecklistPendenciaForm();
  }

  _atualizarEstadoAbasModal() {
    const tabProj = document.getElementById('tabFormProjetos');
    const tabPend = document.getElementById('tabFormPendencias');

    // Aba Projetos só fica bloqueada se estivermos editando uma Pendência AVULSA (sem projeto vinculado)
    const bloquearAbaProjeto = Boolean(this.pendenciaEditandoId && !this.projetoEditandoId);

    if (tabProj) {
      tabProj.disabled = bloquearAbaProjeto;
      tabProj.classList.toggle('opacity-45', bloquearAbaProjeto);
      tabProj.classList.toggle('cursor-not-allowed', bloquearAbaProjeto);
      tabProj.classList.toggle('cursor-pointer', !bloquearAbaProjeto);
      tabProj.title = bloquearAbaProjeto
        ? 'Esta pendência não possui projeto associado. Vincule um projeto no campo "Projeto Associado" para visualizá-lo aqui.'
        : 'Visualizar / editar dados e etapas do Projeto';
    }

    if (tabPend) {
      tabPend.disabled = false;
      tabPend.classList.remove('opacity-45', 'cursor-not-allowed');
      tabPend.classList.add('cursor-pointer');
      tabPend.title = this.projetoEditandoId
        ? `Visualizar ou registrar pendências vinculadas ao Projeto #${this.projetoEditandoId} (sem alterar o projeto)`
        : 'Cadastrar ou editar Pendência';
    }
  }

  alternarAbaForm(aba = 'projeto', salvarRascunho = true) {
    // Impede abrir aba Projetos apenas ao editar uma Pendência avulsa sem projeto vinculado
    if (aba === 'projeto' && this.pendenciaEditandoId && !this.projetoEditandoId) {
      this.ctrl.exibirToast(
        'Esta pendência não possui um projeto associado. Selecione um projeto no campo "Projeto Associado" para visualizá-lo.',
        'info'
      );
      return;
    }

    this.abaFormAtiva = aba;
    const formProj = document.getElementById('formRegistro');
    const formPend = document.getElementById('formPendencia');
    const tabProj = document.getElementById('tabFormProjetos');
    const tabPend = document.getElementById('tabFormPendencias');

    if (aba === 'pendencia') {
      formProj?.classList.add('hidden');
      formProj?.classList.remove('flex');
      formPend?.classList.remove('hidden');
      formPend?.classList.add('flex');
      if (tabProj) tabProj.className = 'px-3.5 py-2 text-xs font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition cursor-pointer';
      if (tabPend) tabPend.className = 'px-3.5 py-2 text-xs font-semibold border-b-2 border-amber-500 text-amber-700 flex items-center gap-1.5 transition cursor-pointer';
      this.ctrl._setText(
        'modalSubtituloForm',
        this.projetoVinculadoId
          ? `Pendência vinculada ao Projeto #${this.projetoVinculadoId} (registro independente)`
          : 'Registre os dados da pendência, prazos e observações'
      );
    } else {
      formPend?.classList.add('hidden');
      formPend?.classList.remove('flex');
      formProj?.classList.remove('hidden');
      formProj?.classList.add('flex');
      if (tabPend) tabPend.className = 'px-3.5 py-2 text-xs font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition cursor-pointer';
      if (tabProj) tabProj.className = 'px-3.5 py-2 text-xs font-semibold border-b-2 border-emerald-600 text-emerald-700 flex items-center gap-1.5 transition cursor-pointer';
      this.ctrl._setText('modalSubtituloForm', 'Preencha os prazos, equipe responsável e etapas sequenciais');
    }

    this._atualizarEstadoAbasModal();
    this._renderizarPainelVinculoPendencia();
    this._atualizarTituloModal();

    if (salvarRascunho) {
      this.salvarRascunhoForm();
    }
  }

  selecionarPendenciaVinculada(pendId) {
    const idNorm = this._normalizarId(pendId);
    const pend = (this.ctrl.bancoDados || []).find(
      x => this._normalizarId(x.id) === idNorm && x.tipo === 'Pendência'
    );
    if (!pend) return;

    this._carregarDadosPendenciaNoForm(pend);
    this._renderizarPainelVinculoPendencia();
    this._atualizarTituloModal();
    this.salvarRascunhoForm();
  }

  prepararNovaPendenciaVinculada() {
    const projRef = this.projetoVinculadoId ? this._obterProjetoPorId(this.projetoVinculadoId) : null;
    this._resetarCamposPendenciaForm(projRef);
    this._renderizarPainelVinculoPendencia();
    this._atualizarTituloModal();
    document.getElementById('inputPendTitulo')?.focus();
    this.salvarRascunhoForm();
  }

  aoAlterarProjetoVinculadoPendencia(projetoId) {
    const projIdNorm = this._normalizarId(projetoId);
    const projRef = projIdNorm ? this._obterProjetoPorId(projIdNorm) : null;

    this.projetoVinculadoId = projRef ? projIdNorm : null;

    if (projRef) {
      // Carrega o projeto na aba Projetos para que o usuário possa alternar e visualizá-lo sem perder nada
      this._carregarDadosProjetoNoForm(projRef);
      // Se estamos criando uma nova pendência, pré-preenche classificação do projeto vinculado
      if (!this.pendenciaEditandoId) {
        const macroPadrao = (this.ctrl.configuracoes.listaCadeiaValor && this.ctrl.configuracoes.listaCadeiaValor[0]) || 'Operações';
        this._selecionarValorComFallback('inputPendMacroCadeiaValor', projRef.macroCadeiaValor, macroPadrao);
        this._selecionarValorComFallback('inputPendCadeiaValor', projRef.cadeiaValor, '');
        this._selecionarValorComFallback('inputPendArea', projRef.area, '');
        if (projRef.prioridade) {
          this._selecionarValorComFallback('inputPendPrioridade', projRef.prioridade, 'P1 - Alta');
        }
      }
    } else if (this.pendenciaEditandoId) {
      // Se desvinculou durante edição de uma pendência, desassocia a aba Projetos
      this.projetoEditandoId = null;
      this.etapasFormAtual = [];
    }

    this._atualizarEstadoAbasModal();
    this._renderizarPainelVinculoPendencia();
    this._atualizarTituloModal();
    this.salvarRascunhoForm();
  }

  // Mantém retrocompatibilidade caso algum ponto chame iniciarNovaPendenciaDoProjeto
  iniciarNovaPendenciaDoProjeto() {
    this.prepararNovaPendenciaVinculada();
    this.alternarAbaForm('pendencia', true);
  }

  _selecionarValorComFallback(selectId, valor, valorPadrao = '') {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const alvo = (valor !== undefined && valor !== null && String(valor).trim() !== '') ? String(valor).trim() : valorPadrao;
    if (alvo && !Array.from(sel.options).some(o => o.value === alvo)) {
      sel.add(new Option(alvo, alvo));
    }
    sel.value = alvo;
  }

  abrirModalForm() {
    this.projetoEditandoId = null;
    this.pendenciaEditandoId = null;
    this.projetoVinculadoId = null;
    this.ctrl.atualizarListasDeFiltro();
    const proximoId = this.ctrl.gerarProximoId();
    this.idSugeridoProjeto = proximoId;
    const hojeISO = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);

    this.ctrl._setText('modalTitulo', 'Cadastrar Atividade');
    this.ctrl._setValue('inputId', proximoId);
    this.ctrl._setValue('inputTitulo', '');
    const macroPadrao = (this.ctrl.configuracoes.listaCadeiaValor && this.ctrl.configuracoes.listaCadeiaValor[0]) || 'Operações';
    const frentePadrao = (this.ctrl.configuracoes.cadeiasValor && this.ctrl.configuracoes.cadeiasValor[0]) || '';
    const equipePadrao = (this.ctrl.configuracoes.equipes && this.ctrl.configuracoes.equipes[0]) || '';
    const prioPadrao = (this.ctrl.configuracoes.prioridades && this.ctrl.configuracoes.prioridades.includes('P1 - Alta'))
      ? 'P1 - Alta'
      : ((this.ctrl.configuracoes.prioridades && this.ctrl.configuracoes.prioridades[0]) || 'P1 - Alta');

    this.ctrl._setValue('inputMacroCadeiaValor', macroPadrao);
    this.ctrl._setValue('inputCadeiaValor', frentePadrao);
    this.ctrl._setValue('inputArea', '');
    this.ctrl._setValue('inputEquipe', equipePadrao);
    this.ctrl._setValue('inputPrioridade', prioPadrao);
    this.ctrl._setValue('inputStatus', 'Não iniciado');
    this.atualizarObrigatoriedadeDatasPorStatus();
    this.ctrl._setValue('inputResponsavel', '');
    this.ctrl._setValue('inputLiderProtheus', '');
    this.ctrl._setValue('inputLiderWebtrade', '');
    this.ctrl._setValue('inputDesenvolvedor', '');

    this.ctrl._setValue('inputPrazoInicio', hojeISO);
    this.ctrl._setValue('inputPrazo', hojeISO);
    this.ctrl._setValue('inputConclusao', '');
    const primeiraEtapaNome = (this.ctrl.configuracoes.etapas && this.ctrl.configuracoes.etapas[0]) ? this.ctrl.configuracoes.etapas[0].nome : 'Dev';

    this.etapasFormAtual = [{
      id: Date.now(),
      titulo: '',
      nome: primeiraEtapaNome,
      subetapa: '',
      prioridade: '',
      responsavel: '',
      dataInicio: hojeISO,
      dataProgramada: hojeISO,
      dataReplanejada: '',
      dataEntrega: '',
      concluida: false,
      obs: ''
    }];
    this.renderizarEtapasForm();
    this.ctrl._setValue('inputProgresso', 0);

    // Reseta campos da aba Pendências em modo criação independente
    this._resetarCamposPendenciaForm(null);

    this.alternarAbaForm('projeto', false);

    const modal = document.getElementById('modalFormulario');
    if (modal) modal.classList.remove('hidden');

    document.getElementById('inputTitulo')?.focus();
    this.salvarRascunhoForm();
  }

  abrirModalEdicao(id) {
    const idBusca = this._normalizarId(id);
    const item = (this.ctrl.bancoDados || []).find(x => this._normalizarId(x.id) === idBusca);
    if (!item) return;

    this.ctrl.atualizarListasDeFiltro();
    const isPendencia = item.tipo === 'Pendência';

    if (!isPendencia) {
      // Abriu um Projeto: carrega o Projeto na aba Projetos e amarra as pendências dele na aba Pendências
      this.projetoVinculadoId = idBusca;
      this._carregarDadosProjetoNoForm(item);

      const pendenciasDoProjeto = this._obterPendenciasVinculadas(idBusca);
      if (pendenciasDoProjeto.length > 0) {
        // Carrega a pendência vinculada mais recente (ou primeira aberta) na aba Pendências para visualização imediata
        const primeiraAberta = pendenciasDoProjeto.find(p => this.ctrl.normalizarStatus(p.status) !== 'Concluído');
        this._carregarDadosPendenciaNoForm(primeiraAberta || pendenciasDoProjeto[0]);
      } else {
        // Nenhuma pendência ainda: prepara aba Pendências para criar uma NOVA pendência vinculada a este projeto
        this._resetarCamposPendenciaForm(item);
      }

      this.alternarAbaForm('projeto', false);
    } else {
      // Abriu uma Pendência: carrega a Pendência na aba Pendências
      this._carregarDadosPendenciaNoForm(item);

      const projIdVinculado = this._normalizarId(item.projetoId || '');
      const projVinculado = projIdVinculado ? this._obterProjetoPorId(projIdVinculado) : null;
      if (projVinculado) {
        this.projetoVinculadoId = projIdVinculado;
        this._carregarDadosProjetoNoForm(projVinculado);
      } else {
        this.projetoEditandoId = null;
        this.projetoVinculadoId = null;
        this.idSugeridoProjeto = null;
        this.etapasFormAtual = [];
        this.ctrl._setValue('inputId', '');
      }

      this.alternarAbaForm('pendencia', false);
    }

    document.getElementById('modalFormulario')?.classList.remove('hidden');
    document.getElementById(isPendencia ? 'inputPendTitulo' : 'inputTitulo')?.focus();
    this.salvarRascunhoForm();
  }

  removerEtapaSequencial(index) {
    if (this.etapasFormAtual.length <= 1) return;
    this.etapasFormAtual.splice(index, 1);
    this.renderizarEtapasForm();
    this.recalcularProgressoPelasEtapas();
    this.salvarRascunhoForm();
  }

  moverEtapaSequencial(index, direcao) {
    const novoIndex = index + direcao;
    if (novoIndex < 0 || novoIndex >= this.etapasFormAtual.length) return;
    const item = this.etapasFormAtual.splice(index, 1)[0];
    this.etapasFormAtual.splice(novoIndex, 0, item);
    this.renderizarEtapasForm();
    this.recalcularProgressoPelasEtapas();
    this.atualizarEstadoBotaoProximaEtapa();
    this.salvarRascunhoForm();
  }

  recalcularProgressoPelasEtapas() {
    const inputProg = document.getElementById('inputProgresso');
    const selStatus = document.getElementById('inputStatus');
    if (!inputProg || this.etapasFormAtual.length === 0) return;
    const total = this.etapasFormAtual.length;
    const concluidas = this.etapasFormAtual.filter(e => Boolean(e.concluida || (e.dataEntrega && String(e.dataEntrega).trim() !== ''))).length;
    const novoProgresso = total > 0 ? Math.round((concluidas / total) * 100) : 0;
    if (novoProgresso === 100) {
      if (selStatus && selStatus.value !== 'Concluído') selStatus.value = 'Concluído';
    } else if (concluidas > 0) {
      if (selStatus && (this.ctrl.normalizarStatus(selStatus.value) === 'Não iniciado' || this.ctrl.normalizarStatus(selStatus.value) === 'Concluído')) {
        selStatus.value = 'Em Andamento';
      }
    }
    inputProg.value = novoProgresso;
  }

  aplicarPesoEtapaAtual() {
    this.recalcularProgressoPelasEtapas();
    const inputProg = document.getElementById('inputProgresso');
    if (inputProg) {
      this.ctrl.exibirToast(`Progresso recalculado proporcionalmente para ${inputProg.value}%`, 'info');
    }
  }

  fecharModalForm() {
    this.projetoEditandoId = null;
    this.pendenciaEditandoId = null;
    this.projetoVinculadoId = null;
    this.idSugeridoProjeto = null;
    this.idSugeridoPendencia = null;
    this.etapasFormAtual = [];
    this.checklistPendenciaFormAtual = [];
    this.ctrl._setValue('inputId', '');
    this.ctrl._setValue('inputPendId', '');
    this._atualizarEstadoAbasModal();
    this._renderizarPainelVinculoPendencia();
    document.getElementById('modalFormulario')?.classList.add('hidden');
    this.ctrl.fecharPopupMesAno();
    this.limparRascunhoForm();
  }

  async _resolverIdParaCriacao(idInformado, { editIdAlvo = null, idSugeridoAlvo = null } = {}) {
    if (editIdAlvo) {
      return { id: this._normalizarId(editIdAlvo), atualizarContador: false };
    }

    const idNorm = this._normalizarId(idInformado);
    const jaExisteLocal = (this.ctrl.bancoDados || []).some(x => this._normalizarId(x.id) === idNorm);
    const manteveSugerido = idSugeridoAlvo !== null && idNorm === this._normalizarId(idSugeridoAlvo);

    if ((manteveSugerido || jaExisteLocal || !idNorm) && this.ctrl.firebaseService && this.ctrl.firebaseService.usuarioAtual) {
      try {
        const idsAtuais = (this.ctrl.bancoDados || []).map(x => x.id);
        const idAtomico = await this.ctrl.firebaseService.gerarProximoIdAtomico(idsAtuais);
        return { id: idAtomico, atualizarContador: false };
      } catch (e) {
        console.warn('Falha ao gerar ID atômico no submit, usando fallback seguro:', e);
      }
    }

    if (jaExisteLocal || !idNorm) {
      return { id: this.ctrl.gerarProximoId(), atualizarContador: true };
    }

    return { id: idNorm, atualizarContador: true };
  }

  async salvarItemForm(event) {
    event.preventDefault();
    if (this._salvandoForm) return;

    // Usa EXCLUSIVAMENTE projetoEditandoId — jamais toca em pendenciaEditandoId
    const isEdicao = Boolean(this.projetoEditandoId);
    const editIdNorm = isEdicao ? this._normalizarId(this.projetoEditandoId) : null;

    if (isEdicao) {
      const existente = (this.ctrl.bancoDados || []).find(x => this._normalizarId(x.id) === editIdNorm);
      if (existente && existente.tipo === 'Pendência') {
        console.error(`[Proteção de Integridade] Bloqueada tentativa de sobrescrever Pendência #${editIdNorm} como Projeto.`);
        this.ctrl.exibirToast('Operação bloqueada: não é permitido sobrescrever uma Pendência existente salvando como Projeto.', 'erro');
        return;
      }
    }

    let id = isEdicao ? editIdNorm : (document.getElementById('inputId')?.value.trim() || '');
    const titulo = document.getElementById('inputTitulo')?.value.trim();
    const macroCadeiaValor = (document.getElementById('inputMacroCadeiaValor')?.value || '').trim();
    const cadeiaValor = document.getElementById('inputCadeiaValor')?.value.trim();
    const area = (document.getElementById('inputArea')?.value || '').trim();
    const equipe = document.getElementById('inputEquipe')?.value.trim();
    const prioridade = document.getElementById('inputPrioridade')?.value;
    const status = this.ctrl.normalizarStatus(document.getElementById('inputStatus')?.value);
    const responsavel = document.getElementById('inputResponsavel')?.value.trim();
    const liderTechProtheus = (document.getElementById('inputLiderProtheus')?.value || '').trim();
    const liderTechWebtrade = (document.getElementById('inputLiderWebtrade')?.value || '').trim();
    const desenvolvedor = (document.getElementById('inputDesenvolvedor')?.value || '').trim();

    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;
    const prazoInicio = normalizarData(document.getElementById('inputPrazoInicio')?.value);
    const prazo = normalizarData(document.getElementById('inputPrazo')?.value);
    const conclusao = normalizarData(document.getElementById('inputConclusao')?.value || '');

    const isBacklog = this._isStatusBacklog(status);

    if (!id || !titulo || !responsavel || (!isBacklog && (!prazoInicio || !prazo))) {
      const msg = isBacklog
        ? 'Preencha os campos obrigatórios (ID, Título e Responsável).'
        : 'Preencha os campos obrigatórios (incluindo Data de Início e Prazo Programado).';
      this.ctrl.exibirToast(msg, 'erro');
      return;
    }

    if (!Array.isArray(this.ctrl.configuracoes.areas)) this.ctrl.configuracoes.areas = [];
    if (area && !this.ctrl.configuracoes.areas.includes(area)) {
      this.ctrl.configuracoes.areas.push(area);
    }

    const etapasSalvar = this.etapasFormAtual.map(e => ({
      id: e.id,
      titulo: e.titulo || '',
      nome: e.nome,
      subetapa: e.subetapa || '',
      prioridade: e.prioridade || '',
      responsavel: e.responsavel || '',
      dependenciaTipo: e.dependenciaTipo || '',
      dependenciaAtividadeId: e.dependenciaAtividadeId || '',
      dependenciaEtapaNome: e.dependenciaEtapaNome || '',
      dataInicio: e.dataInicio || '',
      dataProgramada: e.dataProgramada || '',
      dataReplanejada: e.dataReplanejada || '',
      dataEntrega: e.dataEntrega || '',
      concluida: Boolean(e.concluida),
      obs: e.obs || ''
    }));

    const etapaAtiva = etapasSalvar.find(e => !e.concluida) || etapasSalvar[etapasSalvar.length - 1] || { nome: 'Dev', dataInicio: '', dataProgramada: '', dataReplanejada: '', dataEntrega: '', obs: '', prioridade: '' };
    const etapa = etapaAtiva.nome;
    const etapaDataInicio = etapaAtiva.dataInicio || '';
    const etapaInicio = etapaAtiva.dataProgramada || '';
    const etapaReplanejada = etapaAtiva.dataReplanejada || '';
    const etapaFim = etapaAtiva.dataEntrega || '';
    const etapaObs = etapaAtiva.obs || (etapasSalvar.find(e => e.obs && e.obs.trim())?.obs || '');

    let progresso = Math.min(100, Math.max(0, parseInt(document.getElementById('inputProgresso')?.value, 10) || 0));
    if (status === 'Concluído') {
      progresso = 100;
    } else if (etapasSalvar.length > 0) {
      const concluidas = etapasSalvar.filter(e => Boolean(e.concluida || (e.dataEntrega && String(e.dataEntrega).trim() !== ''))).length;
      progresso = Math.round((concluidas / etapasSalvar.length) * 100);
    }

    if (macroCadeiaValor && !this.ctrl.configuracoes.listaCadeiaValor.includes(macroCadeiaValor)) {
      this.ctrl.configuracoes.listaCadeiaValor.push(macroCadeiaValor);
    }
    if (cadeiaValor && !this.ctrl.configuracoes.cadeiasValor.includes(cadeiaValor)) {
      this.ctrl.configuracoes.cadeiasValor.push(cadeiaValor);
    }
    if (equipe && !this.ctrl.configuracoes.equipes.includes(equipe)) {
      this.ctrl.configuracoes.equipes.push(equipe);
    }

    this._salvandoForm = true;
    try {
      const { id: idResolvido, atualizarContador } = await this._resolverIdParaCriacao(id, {
        editIdAlvo: editIdNorm,
        idSugeridoAlvo: this.idSugeridoProjeto
      });
      id = idResolvido;

      const registro = {
        id, titulo, macroCadeiaValor, cadeiaValor, area, equipe, prioridade, status,
        responsavel, liderTechProtheus, liderTechWebtrade, desenvolvedor,
        prazoInicio, prazo, conclusao, progresso, etapa,
        etapaDataInicio, etapaInicio, etapaReplanejada, etapaFim, etapaObs,
        etapasCiclo: etapasSalvar, tipo: 'Projeto', projetoId: ''
      };

      const idBusca = this._normalizarId(id);
      let backupAnterior = null;
      let idxEditado = -1;

      if (isEdicao) {
        idxEditado = this.ctrl.bancoDados.findIndex(x => this._normalizarId(x.id) === editIdNorm);
        if (idxEditado === -1) {
          this.ctrl.exibirToast(`Projeto ${editIdNorm} não encontrado para atualização.`, 'erro');
          return;
        }
        backupAnterior = JSON.parse(JSON.stringify(this.ctrl.bancoDados[idxEditado]));
        this.ctrl.bancoDados[idxEditado] = { ...this.ctrl.bancoDados[idxEditado], ...registro };
      } else {
        if (this.ctrl.bancoDados.some(x => this._normalizarId(x.id) === idBusca)) {
          this.ctrl.exibirToast('Já existe uma atividade com este ID!', 'erro');
          return;
        }
        this.ctrl.bancoDados.push(registro);
      }

      const salvo = await this.ctrl.salvarAtividadeCloud(id, {
        atualizarContador,
        apenasCriar: !isEdicao
      });

      if (!salvo) {
        if (isEdicao && idxEditado !== -1 && backupAnterior) {
          this.ctrl.bancoDados[idxEditado] = backupAnterior;
        } else if (!isEdicao) {
          this.ctrl.bancoDados = this.ctrl.bancoDados.filter(x => this._normalizarId(x.id) !== idBusca);
        }
        return;
      }

      this.ctrl.exibirToast(
        isEdicao ? `Projeto ${editIdNorm} atualizado!` : `Novo projeto ${id} adicionado!`,
        'sucesso'
      );
      this.ctrl.migrarStatusLegado();
      this.ctrl.atualizarListasDeFiltro();
      this.ctrl.aplicarFiltros(false);
      this.ctrl.configurarRedimensionamentoTabela();
      this.ctrl.atualizarPainelExecutivo();
      this.ctrl.renderizarRoadmap();
      this.fecharModalForm();
    } finally {
      this._salvandoForm = false;
    }
  }

  // ================= CHECKLIST DA ABA PENDÊNCIAS =================
  _atualizarIndicadorProgressoChecklistPend() {
    const lista = Array.isArray(this.checklistPendenciaFormAtual) ? this.checklistPendenciaFormAtual : [];
    const total = lista.length;
    const feitas = lista.filter(c => Boolean(c.concluida)).length;
    const pct = total > 0 ? Math.round((feitas / total) * 100) : 0;

    const badge = document.getElementById('badgeProgressoChecklistPend');
    const barra = document.getElementById('barraProgressoChecklistPend');
    if (badge) {
      badge.innerText = `${feitas}/${total} • ${pct}%`;
      badge.className = pct === 100 && total > 0
        ? 'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800'
        : 'text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800';
    }
    if (barra) {
      barra.style.width = `${pct}%`;
      barra.className = pct === 100 && total > 0
        ? 'bg-emerald-500 h-1.5 rounded-full transition-all duration-300'
        : 'bg-amber-500 h-1.5 rounded-full transition-all duration-300';
    }
    return { total, feitas, pct };
  }

  _recalcularStatusPeloChecklistPendencia() {
    const { total, feitas, pct } = this._atualizarIndicadorProgressoChecklistPend();
    const selStatus = document.getElementById('inputPendStatus');
    if (!selStatus || total === 0) return;

    const statusAtual = this.ctrl.normalizarStatus(selStatus.value);
    if (pct === 100) {
      selStatus.value = 'Concluído';
    } else if (feitas > 0 && (statusAtual === 'Não iniciado' || statusAtual === 'Concluído')) {
      selStatus.value = 'Em Andamento';
    } else if (feitas === 0 && statusAtual === 'Concluído') {
      selStatus.value = 'Em Andamento';
    }
  }

  renderizarChecklistPendenciaForm() {
    const container = document.getElementById('containerChecklistPendencia');
    this._atualizarIndicadorProgressoChecklistPend();
    if (!container) return;

    const lista = Array.isArray(this.checklistPendenciaFormAtual) ? this.checklistPendenciaFormAtual : [];
    if (lista.length === 0) {
      container.innerHTML = `
        <div class="text-[11px] text-slate-400 italic py-2 px-2.5 bg-white/70 border border-dashed border-amber-200 rounded-lg text-center">
          Nenhum item adicionado. Adicione itens acima para acompanhar o progresso (%) desta pendência.
        </div>
      `;
      return;
    }

    container.innerHTML = lista.map((item, idx) => `
      <div class="flex items-center gap-2 px-2.5 py-1.5 bg-white border ${item.concluida ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200'} rounded-lg shadow-2xs transition">
        <input
          type="checkbox"
          ${item.concluida ? 'checked' : ''}
          onchange="app.aoAlternarItemChecklistPendencia(${idx}, this.checked)"
          class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
          title="Marcar item como finalizado"
        >
        <span class="font-mono text-[10px] text-slate-400 shrink-0">#${idx + 1}</span>
        <input
          type="text"
          value="${this.ctrl.escapeHtml(item.titulo || '')}"
          maxlength="200"
          oninput="app.aoAlterarTituloItemChecklistPendencia(${idx}, this.value)"
          class="flex-1 bg-transparent border-none outline-none text-xs ${item.concluida ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}"
          placeholder="Descrição do item..."
        >
        <span class="text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${item.concluida ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
          ${item.concluida ? 'Finalizado' : 'Pendente'}
        </span>
        <button
          type="button"
          onclick="app.removerItemChecklistPendencia(${idx})"
          class="text-slate-300 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition shrink-0 cursor-pointer"
          title="Remover item da lista"
        >
          <i class="fa-solid fa-trash-can text-[10px]"></i>
        </button>
      </div>
    `).join('');
  }

  adicionarItemChecklistPendencia() {
    const input = document.getElementById('inputNovoItemChecklistPend');
    if (!input) return;
    const titulo = input.value.trim().slice(0, 200);
    if (!titulo) {
      input.focus();
      return;
    }

    if (!Array.isArray(this.checklistPendenciaFormAtual)) {
      this.checklistPendenciaFormAtual = [];
    }
    this.checklistPendenciaFormAtual.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      titulo,
      concluida: false
    });
    input.value = '';
    this.renderizarChecklistPendenciaForm();
    this._recalcularStatusPeloChecklistPendencia();
    this.salvarRascunhoForm();
    input.focus();
  }

  aoAlternarItemChecklistPendencia(index, checado) {
    if (!this.checklistPendenciaFormAtual[index]) return;
    this.checklistPendenciaFormAtual[index].concluida = Boolean(checado);
    this.renderizarChecklistPendenciaForm();
    this._recalcularStatusPeloChecklistPendencia();
    this.salvarRascunhoForm();
  }

  aoAlterarTituloItemChecklistPendencia(index, valor) {
    if (!this.checklistPendenciaFormAtual[index]) return;
    this.checklistPendenciaFormAtual[index].titulo = String(valor || '').slice(0, 200);
    this.salvarRascunhoForm();
  }

  removerItemChecklistPendencia(index) {
    if (!this.checklistPendenciaFormAtual[index]) return;
    this.checklistPendenciaFormAtual.splice(index, 1);
    this.renderizarChecklistPendenciaForm();
    this._recalcularStatusPeloChecklistPendencia();
    this.salvarRascunhoForm();
  }

  async salvarPendenciaForm(event) {
    event.preventDefault();
    if (this._salvandoForm) return;

    // Usa EXCLUSIVAMENTE pendenciaEditandoId — jamais usa projetoEditandoId!
    const isEdicao = Boolean(this.pendenciaEditandoId);
    const editIdNorm = isEdicao ? this._normalizarId(this.pendenciaEditandoId) : null;
    const projetoId = this._normalizarId(
      document.getElementById('inputPendProjetoId')?.value || this.projetoVinculadoId || ''
    );

    // GUARDA CRÍTICA DE INTEGRIDADE: nunca permitir sobrescrever um Projeto (ou registro com etapas) ao salvar Pendência
    if (isEdicao) {
      const existente = (this.ctrl.bancoDados || []).find(x => this._normalizarId(x.id) === editIdNorm);
      const possuiEtapas = Boolean(existente && Array.isArray(existente.etapasCiclo) && existente.etapasCiclo.length > 0);
      if (!existente) {
        this.ctrl.exibirToast(`Pendência ${editIdNorm} não encontrada para atualização.`, 'erro');
        return;
      }
      if (existente.tipo !== 'Pendência' || possuiEtapas || (projetoId && editIdNorm === projetoId)) {
        console.error(
          `[Proteção de Integridade] Bloqueada tentativa de salvar Pendência sobre o Projeto #${editIdNorm} (${existente.etapasCiclo?.length || 0} etapas preservadas).`
        );
        this.ctrl.exibirToast(
          'Operação bloqueada: não é permitido sobrescrever um Projeto existente ao salvar uma Pendência.',
          'erro'
        );
        return;
      }
    }

    let id = isEdicao ? editIdNorm : (document.getElementById('inputPendId')?.value.trim() || '');
    const titulo = document.getElementById('inputPendTitulo')?.value.trim();
    const macroCadeiaValor = (document.getElementById('inputPendMacroCadeiaValor')?.value || '').trim();
    const cadeiaValor = (document.getElementById('inputPendCadeiaValor')?.value || '').trim();
    const area = (document.getElementById('inputPendArea')?.value || '').trim();
    const status = this.ctrl.normalizarStatus(document.getElementById('inputPendStatus')?.value);
    const responsavel = document.getElementById('inputPendResponsavel')?.value.trim();
    const prioridade = document.getElementById('inputPendPrioridade')?.value;
    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;
    const prazo = normalizarData(document.getElementById('inputPendDataProgramada')?.value || '');
    const conclusao = normalizarData(document.getElementById('inputPendDataFinal')?.value || '');
    const observacoes = (document.getElementById('inputPendObservacoes')?.value || '').trim().slice(0, 500);

    // Se houver texto digitado no input de novo item ainda não clicado, adiciona automaticamente antes de salvar
    const inputNovoItem = document.getElementById('inputNovoItemChecklistPend');
    if (inputNovoItem && inputNovoItem.value.trim()) {
      this.adicionarItemChecklistPendencia();
    }

    const checklistSalvar = (Array.isArray(this.checklistPendenciaFormAtual) ? this.checklistPendenciaFormAtual : [])
      .map((c, idx) => ({
        id: c.id || (Date.now() + idx),
        titulo: String(c.titulo || '').trim().slice(0, 200),
        concluida: Boolean(c.concluida)
      }))
      .filter(c => c.titulo !== '');

    if (!titulo || !responsavel) {
      this.ctrl.exibirToast('Preencha os campos obrigatórios (Título e Responsável).', 'erro');
      return;
    }

    if (!Array.isArray(this.ctrl.configuracoes.areas)) this.ctrl.configuracoes.areas = [];
    if (area && !this.ctrl.configuracoes.areas.includes(area)) {
      this.ctrl.configuracoes.areas.push(area);
    }
    if (macroCadeiaValor && !this.ctrl.configuracoes.listaCadeiaValor.includes(macroCadeiaValor)) {
      this.ctrl.configuracoes.listaCadeiaValor.push(macroCadeiaValor);
    }
    if (cadeiaValor && !this.ctrl.configuracoes.cadeiasValor.includes(cadeiaValor)) {
      this.ctrl.configuracoes.cadeiasValor.push(cadeiaValor);
    }

    let progresso = 0;
    if (status === 'Concluído' || conclusao) {
      progresso = 100;
    } else if (checklistSalvar.length > 0) {
      const feitas = checklistSalvar.filter(c => c.concluida).length;
      progresso = Math.round((feitas / checklistSalvar.length) * 100);
    }

    this._salvandoForm = true;
    try {
      const { id: idResolvido, atualizarContador } = await this._resolverIdParaCriacao(id, {
        editIdAlvo: editIdNorm,
        idSugeridoAlvo: this.idSugeridoPendencia
      });
      id = idResolvido;

      if (!id || (projetoId && this._normalizarId(id) === projetoId)) {
        this.ctrl.exibirToast('Não foi possível definir um ID independente válido para a pendência.', 'erro');
        return;
      }

      const registro = {
        id,
        tipo: 'Pendência',
        projetoId,
        titulo,
        macroCadeiaValor,
        cadeiaValor,
        area,
        equipe: '',
        prioridade,
        status,
        responsavel,
        liderTechProtheus: '',
        liderTechWebtrade: '',
        desenvolvedor: '',
        prazoInicio: '',
        prazo,
        conclusao,
        progresso,
        etapa: '',
        etapaDataInicio: '',
        etapaInicio: '',
        etapaReplanejada: '',
        etapaFim: '',
        etapaObs: '',
        observacoes,
        etapasCiclo: [],
        checklistPendencia: checklistSalvar
      };

      const idBusca = this._normalizarId(id);
      let backupAnterior = null;
      let idxEditado = -1;

      if (isEdicao) {
        idxEditado = this.ctrl.bancoDados.findIndex(x => this._normalizarId(x.id) === editIdNorm);
        if (idxEditado === -1) {
          this.ctrl.exibirToast(`Pendência ${editIdNorm} não encontrada para atualização.`, 'erro');
          return;
        }
        backupAnterior = JSON.parse(JSON.stringify(this.ctrl.bancoDados[idxEditado]));
        this.ctrl.bancoDados[idxEditado] = { ...this.ctrl.bancoDados[idxEditado], ...registro };
      } else {
        if (this.ctrl.bancoDados.some(x => this._normalizarId(x.id) === idBusca)) {
          this.ctrl.exibirToast('Já existe um registro com este ID! Tente salvar novamente.', 'erro');
          return;
        }
        this.ctrl.bancoDados.push(registro);
      }

      const salvo = await this.ctrl.salvarAtividadeCloud(id, {
        atualizarContador,
        apenasCriar: !isEdicao
      });

      if (!salvo) {
        if (isEdicao && idxEditado !== -1 && backupAnterior) {
          this.ctrl.bancoDados[idxEditado] = backupAnterior;
        } else if (!isEdicao) {
          this.ctrl.bancoDados = this.ctrl.bancoDados.filter(x => this._normalizarId(x.id) !== idBusca);
        }
        return;
      }

      const sufixoVinculo = projetoId ? ` (vinculada ao Projeto #${projetoId})` : '';
      this.ctrl.exibirToast(
        isEdicao ? `Pendência ${editIdNorm} atualizada${sufixoVinculo}!` : `Nova pendência ${id} adicionada${sufixoVinculo}!`,
        'sucesso'
      );
      this.ctrl.migrarStatusLegado();
      this.ctrl.atualizarListasDeFiltro();
      this.ctrl.aplicarFiltros(false);
      this.ctrl.configurarRedimensionamentoTabela();
      this.ctrl.atualizarPainelExecutivo();
      this.ctrl.renderizarRoadmap();
      this.fecharModalForm();
    } finally {
      this._salvandoForm = false;
    }
  }
}

window.AtividadeFormComponent = AtividadeFormComponent;