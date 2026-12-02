// js/controllers/components/configModalComponent.js
class ConfigModalComponent {
  constructor(controller) {
    this.ctrl = controller;
  }

  // ================= MODAL DE CONFIGURAÇÕES =================
  abrirModalConfiguracoes() {
    this.ctrl.migrarStatusLegado();
    this.ctrl._setValue('cfgOrganizacao', this.ctrl.configuracoes.organizacao || '');
    this.ctrl._setValue('cfgCiclo', this.ctrl.configuracoes.ciclo || '');
    this.renderizarTagsConfiguracao();
    document.getElementById('modalConfiguracoes')?.classList.remove('hidden');
  }

  fecharModalConfiguracoes() {
    document.getElementById('modalConfiguracoes')?.classList.add('hidden');
  }

  renderizarTagsConfiguracao() {
    const containerEtapas = document.getElementById('containerTagsEtapas');
    const containerCadeiaValor = document.getElementById('containerTagsCadeiaValor');
    const containerCadeias = document.getElementById('containerTagsCadeias');
    const containerEquipes = document.getElementById('containerTagsEquipes');
    const containerStatus = document.getElementById('containerTagsStatus');
    const containerAnos = document.getElementById('containerTagsAnosConfig');

    if (!this.ctrl.configuracoes.listaCadeiaValor) {
      this.ctrl.configuracoes.listaCadeiaValor = [...(window.configuracoesPadrao?.listaCadeiaValor || ['Operações', 'Comercial', 'Financeiro', 'Tecnologia', 'Suprimentos'])];
    }
    this.ctrl._setText('badgeTotalEtapas', `${this.ctrl.configuracoes.etapas.length} etapas`);
    this.ctrl._setText('badgeTotalCadeiaValor', `${this.ctrl.configuracoes.listaCadeiaValor.length} cadastrados`);
    this.ctrl._setText('badgeTotalCadeias', `${this.ctrl.configuracoes.cadeiasValor.length} cadastrados`);
    this.ctrl._setText('badgeTotalEquipes', `${this.ctrl.configuracoes.equipes.length} equipes`);
    this.ctrl._setText('badgeTotalStatus', `${(this.ctrl.configuracoes.statusList || []).length} status`);
    if (!this.ctrl.configuracoes.anosRoadmap) this.ctrl.configuracoes.anosRoadmap = [2025, 2026, 2027];
    this.ctrl._setText('badgeTotalAnosConfig', `${this.ctrl.configuracoes.anosRoadmap.length} anos`);

    if (containerEtapas) {
      containerEtapas.innerHTML = this.ctrl.configuracoes.etapas.map((etapa, idx) => `
        <div class="flex items-center justify-between p-2 bg-white border border-slate-200 rounded-lg text-xs shadow-2xs hover:border-slate-300 transition">
          <span class="font-medium text-slate-800 truncate pr-1">${this.ctrl.escapeHtml(etapa.nome)}</span>
          <div class="flex items-center gap-1 shrink-0">
            <div class="flex items-center bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
              <input
                type="number" min="0" max="100" value="${etapa.peso}"
                onchange="app.atualizarPesoEtapa('${this.ctrl.escapeAttrJs(etapa.nome)}', this.value)"
                class="w-10 bg-transparent font-mono font-bold text-emerald-700 text-xs text-right outline-none"
                title="Edite diretamente para valor manual"
              >
              <span class="text-slate-400 font-mono text-[10px]">%</span>
            </div>
            <button type="button" onclick="app.moverEtapa(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="text-slate-300 hover:text-slate-700 disabled:opacity-20 p-1">
              <i class="fa-solid fa-arrow-up text-[10px]"></i>
            </button>
            <button type="button" onclick="app.moverEtapa(${idx}, 1)" ${idx === this.ctrl.configuracoes.etapas.length - 1 ? 'disabled' : ''} class="text-slate-300 hover:text-slate-700 disabled:opacity-20 p-1">
              <i class="fa-solid fa-arrow-down text-[10px]"></i>
            </button>
            <button type="button" onclick="app.removerEtapaConfig('${this.ctrl.escapeAttrJs(etapa.nome)}')" class="text-slate-300 hover:text-rose-600 p-1">
              <i class="fa-solid fa-xmark text-xs"></i>
            </button>
          </div>
        </div>
      `).join('');
    }

    const list = this.ctrl.configuracoes.statusList || [];
    if (containerStatus) {
      containerStatus.innerHTML = list.map((st, idx) => `
        <div class="flex items-center justify-between p-2 bg-white border border-slate-200 rounded-lg text-xs shadow-2xs hover:border-slate-300 transition gap-2">
          <div class="flex items-center gap-2 min-w-0 flex-1">
            <span class="font-mono text-[10px] text-slate-400 w-4">${idx + 1}.</span>
            <input
              type="text" value="${this.ctrl.escapeHtml(st)}"
              onchange="app.renomearStatusConfig(${idx}, this.value)"
              class="flex-1 px-2 py-0.5 border border-slate-200 rounded text-xs font-semibold text-slate-800 outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
            >
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="app.moverStatus(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="text-slate-300 hover:text-slate-700 disabled:opacity-20 p-1">
              <i class="fa-solid fa-arrow-up text-[10px]"></i>
            </button>
            <button type="button" onclick="app.moverStatus(${idx}, 1)" ${idx === list.length - 1 ? 'disabled' : ''} class="text-slate-300 hover:text-slate-700 disabled:opacity-20 p-1">
              <i class="fa-solid fa-arrow-down text-[10px]"></i>
            </button>
            <button type="button" onclick="app.removerStatusConfig('${this.ctrl.escapeAttrJs(st)}')" class="text-slate-300 hover:text-rose-600 p-1 ml-1">
              <i class="fa-solid fa-xmark text-xs"></i>
            </button>
          </div>
        </div>
      `).join('');
    }

    if (containerCadeiaValor) {
      containerCadeiaValor.innerHTML = (this.ctrl.configuracoes.listaCadeiaValor || []).map((cv, idx) => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(cv)}</span>
          <button type="button" onclick="app.removerCadeiaValorConfig(${idx})" class="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer transition" title="Remover ${this.ctrl.escapeAttrJs(cv)}">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

    if (containerCadeias) {
      containerCadeias.innerHTML = this.ctrl.configuracoes.cadeiasValor.map(c => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(c)}</span>
          <button type="button" onclick="app.removerCadeiaConfig('${this.ctrl.escapeAttrJs(c)}')" class="text-slate-400 hover:text-rose-600">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

     if (!Array.isArray(this.ctrl.configuracoes.areas)) {
      this.ctrl.configuracoes.areas = [...(window.configuracoesPadrao?.areas || [])];
    }
    this.ctrl._setText('badgeTotalAreas', `${this.ctrl.configuracoes.areas.length} cadastradas`);

    const containerAreas = document.getElementById('containerTagsAreas');
    if (containerAreas) {
      containerAreas.innerHTML = this.ctrl.configuracoes.areas.map(area => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(area)}</span>
          <button type="button" onclick="app.removerAreaConfig('${this.ctrl.escapeAttrJs(area)}')" class="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer transition" title="Remover ${this.ctrl.escapeAttrJs(area)}">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

    if (!Array.isArray(this.ctrl.configuracoes.subetapas)) {
      this.ctrl.configuracoes.subetapas = [...(window.configuracoesPadrao?.subetapas || [])];
    }
    this.ctrl._setText('badgeTotalSubetapas', `${this.ctrl.configuracoes.subetapas.length} cadastradas`);

    const containerSubetapas = document.getElementById('containerTagsSubetapas');
    if (containerSubetapas) {
      containerSubetapas.innerHTML = this.ctrl.configuracoes.subetapas.map(sub => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(sub)}</span>
          <button type="button" onclick="app.removerSubetapaConfig('${this.ctrl.escapeAttrJs(sub)}')" class="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer transition" title="Remover ${this.ctrl.escapeAttrJs(sub)}">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

    if (containerEquipes) {
      containerEquipes.innerHTML = this.ctrl.configuracoes.equipes.map(eq => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(eq)}</span>
          <button type="button" onclick="app.removerEquipeConfig('${this.ctrl.escapeAttrJs(eq)}')" class="text-slate-400 hover:text-rose-600">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

    if (containerAnos) {
      const anosOrd = [...this.ctrl.configuracoes.anosRoadmap].sort((a, b) => a - b);
      containerAnos.innerHTML = anosOrd.map(ano => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs shadow-2xs font-mono font-semibold">
          <i class="fa-regular fa-calendar text-[10px] text-emerald-600"></i>
          <span>${ano}</span>
          <button type="button" onclick="app.removerAnoConfig(${ano})" class="text-slate-400 hover:text-rose-600">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }

    if (!this.ctrl.configuracoes.prioridades) {
      this.ctrl.configuracoes.prioridades = [...(window.configuracoesPadrao?.prioridades || ['P0 - Crítica', 'P1 - Alta', 'P2 - Média', 'P3 - Baixa'])];
    }
    this.ctrl._setText('badgeTotalPrioridades', `${this.ctrl.configuracoes.prioridades.length} cadastradas`);

    const containerPrioridades = document.getElementById('containerTagsPrioridades');
    if (containerPrioridades) {
      containerPrioridades.innerHTML = this.ctrl.configuracoes.prioridades.map(p => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs font-medium">
          <span>${this.ctrl.escapeHtml(p)}</span>
          <button type="button" onclick="app.removerPrioridadeConfig('${this.ctrl.escapeAttrJs(p)}')" class="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer transition" title="Remover ${this.ctrl.escapeAttrJs(p)}">
            <i class="fa-solid fa-xmark text-[10px]"></i>
          </button>
        </span>
      `).join('');
    }
  }

  adicionarAnoConfig() {
    const input = document.getElementById('inputNovoAnoConfig');
    if (!input) return;
    const valor = parseInt(input.value, 10);
    if (isNaN(valor) || valor < 2000 || valor > 2099) {
      this.ctrl.exibirToast('Informe um ano válido (ex: 2027).', 'erro');
      return;
    }
    if (!this.ctrl.configuracoes.anosRoadmap) this.ctrl.configuracoes.anosRoadmap = [];
    if (this.ctrl.configuracoes.anosRoadmap.includes(valor)) {
      this.ctrl.exibirToast('Este ano já está cadastrado.', 'info');
      return;
    }
    this.ctrl.configuracoes.anosRoadmap.push(valor);
    this.ctrl.configuracoes.anosRoadmap.sort((a, b) => a - b);
    input.value = '';
    this.renderizarTagsConfiguracao();
    this.ctrl.popularDropdownHorizonteAnos();
  }

  removerAnoConfig(ano) {
    ano = Number(ano);
    if (!this.ctrl.configuracoes.anosRoadmap || this.ctrl.configuracoes.anosRoadmap.length <= 1) {
      this.ctrl.exibirToast('Mantenha pelo menos um ano configurado para o Roadmap.', 'erro');
      return;
    }
    this.ctrl.configuracoes.anosRoadmap = this.ctrl.configuracoes.anosRoadmap.filter(a => a !== ano);
    if (this.ctrl.roadmapComponent) {
      this.ctrl.roadmapComponent.roadmapAnosSelecionados = this.ctrl.roadmapComponent.roadmapAnosSelecionados.filter(a => a !== ano);
      if (this.ctrl.roadmapComponent.roadmapAnosSelecionados.length === 0) {
        this.ctrl.roadmapComponent.roadmapAnosSelecionados = [this.ctrl.configuracoes.anosRoadmap[0]];
      }
    }
    this.renderizarTagsConfiguracao();
    this.ctrl.popularDropdownHorizonteAnos();
    this.ctrl.atualizarGradeTemporalRoadmap();
    this.ctrl.renderizarRoadmap();
  }

  renomearStatusConfig(idx, novoNome) {
    novoNome = this.ctrl.normalizarStatus(novoNome.trim());
    if (!novoNome) return this.renderizarTagsConfiguracao();
    const nomeAntigo = this.ctrl.configuracoes.statusList[idx];
    if (nomeAntigo === novoNome) return;
    this.ctrl.configuracoes.statusList[idx] = novoNome;
    this.ctrl.bancoDados.forEach(item => {
      if (this.ctrl.normalizarStatus(item.status) === this.ctrl.normalizarStatus(nomeAntigo)) {
        item.status = novoNome;
      }
    });
    if (this.ctrl.statusFiltroPainelAtivo === nomeAntigo) this.ctrl.statusFiltroPainelAtivo = novoNome;
    this.renderizarTagsConfiguracao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.aplicarFiltros(false);
    this.ctrl.atualizarPainelExecutivo();
  }

  moverStatus(index, direcao) {
    const novoIndex = index + direcao;
    if (novoIndex < 0 || novoIndex >= this.ctrl.configuracoes.statusList.length) return;
    const item = this.ctrl.configuracoes.statusList.splice(index, 1)[0];
    this.ctrl.configuracoes.statusList.splice(novoIndex, 0, item);
    this.renderizarTagsConfiguracao();
  }

  adicionarStatusConfig() {
    const input = document.getElementById('inputNovoStatus');
    if (!input) return;
    const valor = this.ctrl.normalizarStatus(input.value.trim());
    if (!valor) return;
    if (!this.ctrl.configuracoes.statusList) this.ctrl.configuracoes.statusList = [];
    if (this.ctrl.configuracoes.statusList.includes(valor)) {
      this.ctrl.exibirToast('Este status já está cadastrado.', 'info');
      return;
    }
    this.ctrl.configuracoes.statusList.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
  }

  removerStatusConfig(nomeStatus) {
    if (this.ctrl.configuracoes.statusList.length <= 1) {
      this.ctrl.exibirToast('A planilha precisa de pelo menos um status.', 'erro');
      return;
    }
    this.ctrl.configuracoes.statusList = this.ctrl.configuracoes.statusList.filter(s => s !== nomeStatus);
    this.renderizarTagsConfiguracao();
  }

  adicionarPrioridadeConfig() {
    const input = document.getElementById('inputNovaPrioridade');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor) return;
    if (!this.ctrl.configuracoes.prioridades) this.ctrl.configuracoes.prioridades = [];
    if (this.ctrl.configuracoes.prioridades.some(p => p.toLowerCase() === valor.toLowerCase())) {
      this.ctrl.exibirToast('Esta prioridade já está cadastrada.', 'info');
      return;
    }
    this.ctrl.configuracoes.prioridades.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.renderizarRoadmap();
    this.ctrl.salvarNoLocalStorage();
    this.ctrl.exibirToast(`Prioridade "${valor}" adicionada!`, 'sucesso');
  }

  removerPrioridadeConfig(nomePrioridade) {
    if (this.ctrl.configuracoes.prioridades.length <= 1) {
      this.ctrl.exibirToast('Mantenha pelo menos uma prioridade cadastrada.', 'erro');
      return;
    }
    this.ctrl.configuracoes.prioridades = this.ctrl.configuracoes.prioridades.filter(p => p !== nomePrioridade);
    this.renderizarTagsConfiguracao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.renderizarRoadmap();
    this.ctrl.salvarNoLocalStorage();
    this.ctrl.exibirToast('Prioridade removida!', 'info');
  }

  moverEtapa(index, direcao) {
    const novoIndex = index + direcao;
    if (novoIndex < 0 || novoIndex >= this.ctrl.configuracoes.etapas.length) return;
    const item = this.ctrl.configuracoes.etapas.splice(index, 1)[0];
    this.ctrl.configuracoes.etapas.splice(novoIndex, 0, item);
    const chkAuto = document.getElementById('chkPesosAutomaticos');
    if (chkAuto && chkAuto.checked) {
      this.distribuirPesosEtapas(false);
    } else {
      this.renderizarTagsConfiguracao();
    }
  }

  removerEtapaConfig(nomeEtapa) {
    if (this.ctrl.configuracoes.etapas.length <= 1) {
      this.ctrl.exibirToast('A planilha precisa de pelo menos uma etapa.', 'erro');
      return;
    }
    this.ctrl.configuracoes.etapas = this.ctrl.configuracoes.etapas.filter(e => e.nome !== nomeEtapa);
    const chkAuto = document.getElementById('chkPesosAutomaticos');
    if (chkAuto && chkAuto.checked) {
      this.distribuirPesosEtapas(false);
    } else {
      this.renderizarTagsConfiguracao();
    }
  }

  adicionarEtapaConfig() {
    const input = document.getElementById('inputNovaEtapa');
    const inputPeso = document.getElementById('inputNovoPesoEtapa');
    const chkAuto = document.getElementById('chkPesosAutomaticos');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor) return;
    if (this.ctrl.configuracoes.etapas.some(e => e.nome.toLowerCase() === valor.toLowerCase())) {
      this.ctrl.exibirToast('Esta etapa já está cadastrada.', 'info');
      return;
    }
    const isAuto = chkAuto ? chkAuto.checked : (inputPeso && inputPeso.value.trim() === '');
    let pesoManual = Math.min(100, Math.max(0, parseInt(inputPeso?.value, 10) || 0));
    this.ctrl.configuracoes.etapas.push({ nome: valor, peso: isAuto ? 0 : pesoManual });
    input.value = '';
    if (inputPeso) inputPeso.value = '50';
    if (isAuto) {
      this.distribuirPesosEtapas(false);
      this.ctrl.exibirToast(`Etapa "${valor}" adicionada e pesos recalculados!`, 'sucesso');
    } else {
      this.renderizarTagsConfiguracao();
      this.ctrl.exibirToast(`Etapa "${valor}" adicionada com peso manual (${pesoManual}%)!`, 'sucesso');
    }
  }

  atualizarPesoEtapa(nomeEtapa, novoPeso) {
    const item = this.ctrl.configuracoes.etapas.find(e => e.nome === nomeEtapa);
    if (item) {
      item.peso = Math.min(100, Math.max(0, parseInt(novoPeso, 10) || 0));
      const chkAuto = document.getElementById('chkPesosAutomaticos');
      if (chkAuto) chkAuto.checked = false;
    }
  }

  distribuirPesosEtapas(notificar = true) {
    const etapas = this.ctrl.configuracoes.etapas;
    const total = etapas.length;
    if (total === 0) return;
    if (total === 1) {
      etapas[0].peso = 100;
    } else {
      etapas.forEach((etapa, idx) => {
        etapa.peso = Math.round((idx / (total - 1)) * 100);
      });
    }
    this.renderizarTagsConfiguracao();
    if (notificar) {
      this.ctrl.exibirToast('Pesos das etapas recalculados automaticamente (0% a 100%)!', 'sucesso');
    }
  }

  adicionarCadeiaValorConfig() {
    const input = document.getElementById('inputNovaCadeiaValor');
    if (!input) return;
    const valor = input.value.trim();
    if (!this.ctrl.configuracoes.listaCadeiaValor) this.ctrl.configuracoes.listaCadeiaValor = [];
    if (!valor) return;
    if (this.ctrl.configuracoes.listaCadeiaValor.some(item => item.toLowerCase() === valor.toLowerCase())) {
      this.ctrl.exibirToast('Esta cadeia de valor já está cadastrada.', 'info');
      return;
    }
    this.ctrl.configuracoes.listaCadeiaValor.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.salvarNoLocalStorage();
  }

  removerCadeiaValorConfig(identificador) {
    if (!this.ctrl.configuracoes.listaCadeiaValor || this.ctrl.configuracoes.listaCadeiaValor.length <= 1) {
      this.ctrl.exibirToast('Mantenha pelo menos uma cadeia de valor cadastrada.', 'info');
      return;
    }
    if (typeof identificador === 'number') {
      this.ctrl.configuracoes.listaCadeiaValor.splice(identificador, 1);
    } else {
      const termo = String(identificador).trim().toLowerCase();
      this.ctrl.configuracoes.listaCadeiaValor = this.ctrl.configuracoes.listaCadeiaValor.filter(
        item => String(item).trim().toLowerCase() !== termo
      );
    }
    this.renderizarTagsConfiguracao();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.salvarNoLocalStorage();
  }

  adicionarCadeiaConfig() {
    const input = document.getElementById('inputNovaCadeia');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor || this.ctrl.configuracoes.cadeiasValor.includes(valor)) return;
    this.ctrl.configuracoes.cadeiasValor.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
  }

  removerCadeiaConfig(c) {
    if (this.ctrl.configuracoes.cadeiasValor.length <= 1) return;
    this.ctrl.configuracoes.cadeiasValor = this.ctrl.configuracoes.cadeiasValor.filter(item => item !== c);
    this.renderizarTagsConfiguracao();
  }

  adicionarAreaConfig() {
    const input = document.getElementById('inputNovaArea');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor) return;
    if (!Array.isArray(this.ctrl.configuracoes.areas)) this.ctrl.configuracoes.areas = [];
    if (this.ctrl.configuracoes.areas.some(a => a.toLowerCase() === valor.toLowerCase())) {
      this.ctrl.exibirToast('Esta área já está cadastrada.', 'info');
      return;
    }
    this.ctrl.configuracoes.areas.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
  }

  removerAreaConfig(area) {
    if (!Array.isArray(this.ctrl.configuracoes.areas)) return;
    this.ctrl.configuracoes.areas = this.ctrl.configuracoes.areas.filter(item => item !== area);
    this.renderizarTagsConfiguracao();
  }

  adicionarSubetapaConfig() {
    const input = document.getElementById('inputNovaSubetapa');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor) return;
    if (!Array.isArray(this.ctrl.configuracoes.subetapas)) this.ctrl.configuracoes.subetapas = [];
    if (this.ctrl.configuracoes.subetapas.some(s => s.toLowerCase() === valor.toLowerCase())) {
      this.ctrl.exibirToast('Esta subetapa já está cadastrada.', 'info');
      return;
    }
    this.ctrl.configuracoes.subetapas.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
  }

  removerSubetapaConfig(sub) {
    if (!Array.isArray(this.ctrl.configuracoes.subetapas)) return;
    this.ctrl.configuracoes.subetapas = this.ctrl.configuracoes.subetapas.filter(item => item !== sub);
    this.renderizarTagsConfiguracao();
  }

  adicionarEquipeConfig() {
    const input = document.getElementById('inputNovaEquipe');
    if (!input) return;
    const valor = input.value.trim();
    if (!valor || this.ctrl.configuracoes.equipes.includes(valor)) return;
    this.ctrl.configuracoes.equipes.push(valor);
    input.value = '';
    this.renderizarTagsConfiguracao();
  }

  removerEquipeConfig(eq) {
    if (this.ctrl.configuracoes.equipes.length <= 1) return;
    this.ctrl.configuracoes.equipes = this.ctrl.configuracoes.equipes.filter(item => item !== eq);
    this.renderizarTagsConfiguracao();
  }

  async salvarConfiguracoesForm() {
    const elOrg = document.getElementById('cfgOrganizacao');
    const elCiclo = document.getElementById('cfgCiclo');
    this.ctrl.configuracoes.organizacao = elOrg ? elOrg.value.trim() || 'Prioridades dos Projetos BRG' : 'Prioridades dos Projetos BRG';
    this.ctrl.configuracoes.ciclo = elCiclo ? elCiclo.value.trim() || 'Ciclo Q4 2026' : 'Ciclo Q4 2026';

  
    this.ctrl.normalizarEtapasConfiguracao();
    this.ctrl.atualizarListasDeFiltro();

    const chkSincronizar = document.getElementById('chkSincronizarAtividades');
    const deveSincronizar = chkSincronizar ? chkSincronizar.checked : true;
    const itensRecalculados = [];

    if (deveSincronizar && Array.isArray(this.ctrl.bancoDados) && this.ctrl.bancoDados.length > 0) {
      const estadoAnterior = new Map(
        this.ctrl.bancoDados.map(it => [String(it.id).trim(), { progresso: it.progresso, etapa: it.etapa }])
      );
      this.ctrl.recalcularProgressoTodasAtividades(false);
      this.ctrl.bancoDados.forEach(it => {
        const ant = estadoAnterior.get(String(it.id).trim());
        if (!ant || ant.progresso !== it.progresso || ant.etapa !== it.etapa) {
          itensRecalculados.push(it);
        }
      });
    }

    // Atualiza textos de cabeçalho imediatamente na UI
    this.ctrl._setText('lblHeaderTitulo', this.ctrl.configuracoes.organizacao);
    this.ctrl._setText('lblSubheaderCiclo', this.ctrl.configuracoes.ciclo);

    this.fecharModalConfiguracoes();
    this.ctrl.atualizarPainelExecutivo();

    // Grava configurações e somente as atividades cujo progresso/etapa realmente mudou
    await this.ctrl.salvarConfiguracoesCloud(itensRecalculados);
    this.ctrl.exibirToast('Configurações salvas e sincronizadas com o Firebase!', 'sucesso');
  }
}

window.ConfigModalComponent = ConfigModalComponent;