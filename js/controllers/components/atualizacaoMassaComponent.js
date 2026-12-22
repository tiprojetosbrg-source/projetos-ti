// js/controllers/components/atualizacaoMassaComponent.js
class AtualizacaoMassaComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.idsSelecionados = new Set();
    this.etapasSelecionadas = new Map(); // Map<idAtividade, Set<idxEtapa>>
    this.atividadesExpandidas = new Set();
    this.regras = [];
    this.ultimaSimulacao = null;
    this.termoBuscaAtividades = '';

    this.camposAtividade = [
      { id: 'macroCadeiaValor', rotulo: 'Cadeia de Valor', tipo: 'select', fonte: 'listaCadeiaValor' },
      { id: 'cadeiaValor', rotulo: 'Projetos', tipo: 'select', fonte: 'cadeiasValor' },
      { id: 'area', rotulo: 'Área', tipo: 'select', fonte: 'areas' },
      { id: 'equipe', rotulo: 'Equipe', tipo: 'select', fonte: 'equipes' },
      { id: 'status', rotulo: 'Status Geral', tipo: 'select', fonte: 'statusList' },
      { id: 'prioridade', rotulo: 'Prioridade', tipo: 'select', fonte: 'prioridades' },
      { id: 'responsavel', rotulo: 'Responsável', tipo: 'text' },
      { id: 'liderTechProtheus', rotulo: 'Líder Tech Protheus', tipo: 'text' },
      { id: 'liderTechWebtrade', rotulo: 'Líder Tech Webtrade', tipo: 'text' },
      { id: 'desenvolvedor', rotulo: 'Desenvolvedor', tipo: 'text' },
      { id: 'prazoInicio', rotulo: 'Data Início', tipo: 'date' },
      { id: 'prazo', rotulo: 'Prazo Programado', tipo: 'date' },
      { id: 'conclusao', rotulo: 'Conclusão Efetiva', tipo: 'date' }
    ];

    this.camposEtapa = [
      { id: 'concluida', rotulo: 'Situação da Etapa', tipo: 'statusEtapa' },
      { id: 'nome', rotulo: 'Macro Etapa', tipo: 'select', fonte: 'etapas' },
      { id: 'subetapa', rotulo: 'Subetapa', tipo: 'select', fonte: 'subetapas' },
      { id: 'prioridade', rotulo: 'Prioridade da Etapa', tipo: 'select', fonte: 'prioridades' },
      { id: 'responsavel', rotulo: 'Responsável da Etapa', tipo: 'text' },
      { id: 'dataInicio', rotulo: 'Data Início (Etapa)', tipo: 'date' },
      { id: 'dataProgramada', rotulo: 'Data Programada (Etapa)', tipo: 'date' },
      { id: 'dataReplanejada', rotulo: 'Dt Replanejada (Etapa)', tipo: 'date' },
      { id: 'dataEntrega', rotulo: 'Data de Entrega (Etapa)', tipo: 'date' }
    ];
  }

  abrirModal() {
    this.termoBuscaAtividades = '';
    this.ultimaSimulacao = null;

    // Pré-seleciona automaticamente as atividades filtradas na tabela e suas respectivas etapas
    const baseInicial = (this.ctrl.itensFiltradosAtuais && this.ctrl.itensFiltradosAtuais.length > 0)
      ? this.ctrl.itensFiltradosAtuais
      : (this.ctrl.bancoDados || []);
    this._selecionarListaCompleta(baseInicial);

    // Se houver poucas atividades filtradas, expande automaticamente para facilitar visualização das etapas
    this.atividadesExpandidas = new Set();
    if (baseInicial.length <= 5) {
      baseInicial.forEach(it => {
        if (Array.isArray(it.etapasCiclo) && it.etapasCiclo.length > 0) {
          this.atividadesExpandidas.add(String(it.id).trim());
        }
      });
    }

    if (this.regras.length === 0) {
      this.regras = [this._criarRegraPadrao()];
    }

    const inputBusca = document.getElementById('buscaAtividadesMassa');
    if (inputBusca) inputBusca.value = '';

    this.renderizarListaAtividades();
    this.renderizarRegras();
    this.limparPrevia();

    document.getElementById('modalAtualizacaoMassa')?.classList.remove('hidden');
  }

  fecharModal() {
    document.getElementById('modalAtualizacaoMassa')?.classList.add('hidden');
  }

  _criarRegraPadrao() {
    return {
      id: Date.now() + Math.floor(Math.random() * 1000),
      nivel: 'etapa',
      campo: 'concluida',
      de: '__QUALQUER__',
      para: 'Concluída'
    };
  }

  _obterCatalogoCampos(nivel) {
    return nivel === 'etapa' ? this.camposEtapa : this.camposAtividade;
  }

  _obterMetaCampo(nivel, campoId) {
    return this._obterCatalogoCampos(nivel).find(c => c.id === campoId) || this._obterCatalogoCampos(nivel)[0];
  }

  _obterOpcoesCampo(meta, incluirDoBanco = false, nivel = 'atividade') {
    const cfg = this.ctrl.configuracoes || {};
    let lista = [];

    if (meta.tipo === 'statusEtapa') {
      return ['Pendente', 'Concluída'];
    }

    if (meta.fonte === 'etapas') {
      lista = (cfg.etapas || []).map(e => (typeof e === 'string' ? e : e.nome));
    } else if (meta.fonte && Array.isArray(cfg[meta.fonte])) {
      lista = [...cfg[meta.fonte]];
    }

    if (incluirDoBanco) {
      const banco = this.ctrl.bancoDados || [];
      banco.forEach(item => {
        if (nivel === 'atividade') {
          const val = String(item[meta.id] || '').trim();
          if (val) lista.push(val);
        } else {
          const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
          etapas.forEach(et => {
            const val = String(et[meta.id] || '').trim();
            if (val) lista.push(val);
          });
        }
      });
    }

    return [...new Set(lista.filter(Boolean))];
  }

  // ================= SELEÇÃO DE ATIVIDADES E ETAPAS =================
  _obterAtividadePorId(idStr) {
    return (this.ctrl.bancoDados || []).find(it => String(it.id).trim() === idStr) || null;
  }

  _selecionarListaCompleta(lista) {
    this.idsSelecionados = new Set();
    this.etapasSelecionadas = new Map();
    (lista || []).forEach(it => {
      const idStr = String(it.id).trim();
      this.idsSelecionados.add(idStr);
      const etapas = Array.isArray(it.etapasCiclo) ? it.etapasCiclo : [];
      if (etapas.length > 0) {
        this.etapasSelecionadas.set(idStr, new Set(etapas.map((_, idx) => idx)));
      }
    });
  }

  _contarEtapasSelecionadas() {
    let total = 0;
    this.etapasSelecionadas.forEach(set => { total += set.size; });
    return total;
  }

  _obterAtividadesComAlgumaSelecao() {
    const ids = new Set(this.idsSelecionados);
    this.etapasSelecionadas.forEach((set, id) => {
      if (set.size > 0) ids.add(id);
    });
    return ids.size;
  }

  _obterAtividadesVisiveis() {
    const banco = this.ctrl.bancoDados || [];
    const termo = this.termoBuscaAtividades;
    return banco.filter(item => {
      if (!termo) return true;
      const textoAtiv = `${item.id} ${item.titulo} ${item.cadeiaValor} ${item.area || ''} ${item.responsavel} ${item.status}`.toLowerCase();
      if (textoAtiv.includes(termo)) return true;
      const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
      return etapas.some(et => {
        const textoEt = `${et.nome || ''} ${et.titulo || ''} ${et.subetapa || ''} ${et.responsavel || ''}`.toLowerCase();
        return textoEt.includes(termo);
      });
    });
  }

  filtrarListaAtividades(termo) {
    this.termoBuscaAtividades = String(termo || '').toLowerCase().trim();
    if (this.termoBuscaAtividades) {
      const t = this.termoBuscaAtividades;
      (this.ctrl.bancoDados || []).forEach(item => {
        const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
        const bateuEtapa = etapas.some(et =>
          `${et.nome || ''} ${et.titulo || ''} ${et.subetapa || ''} ${et.responsavel || ''}`.toLowerCase().includes(t)
        );
        if (bateuEtapa) {
          this.atividadesExpandidas.add(String(item.id).trim());
        }
      });
    }
    this.renderizarListaAtividades();
  }

  toggleExpandirAtividade(id) {
    const idStr = String(id).trim();
    if (this.atividadesExpandidas.has(idStr)) {
      this.atividadesExpandidas.delete(idStr);
    } else {
      this.atividadesExpandidas.add(idStr);
    }
    this.renderizarListaAtividades();
  }

  alternarExpandirTodas() {
    const comEtapas = this._obterAtividadesVisiveis()
      .filter(it => Array.isArray(it.etapasCiclo) && it.etapasCiclo.length > 0)
      .map(it => String(it.id).trim());
    const algumaExpandida = comEtapas.some(id => this.atividadesExpandidas.has(id));
    if (algumaExpandida) {
      comEtapas.forEach(id => this.atividadesExpandidas.delete(id));
    } else {
      comEtapas.forEach(id => this.atividadesExpandidas.add(id));
    }
    this.renderizarListaAtividades();
  }

  alternarAtividade(id, checado) {
    const idStr = String(id).trim();
    const item = this._obterAtividadePorId(idStr);
    const etapas = Array.isArray(item?.etapasCiclo) ? item.etapasCiclo : [];

    if (checado) {
      this.idsSelecionados.add(idStr);
      if (etapas.length > 0) {
        this.etapasSelecionadas.set(idStr, new Set(etapas.map((_, idx) => idx)));
      }
    } else {
      this.idsSelecionados.delete(idStr);
      this.etapasSelecionadas.delete(idStr);
    }

    this.renderizarListaAtividades();
    this.limparPrevia();
  }

  alternarEtapa(id, idxEtapa, checado) {
    const idStr = String(id).trim();
    const idx = Number(idxEtapa);
    const item = this._obterAtividadePorId(idStr);
    const totalEtapas = Array.isArray(item?.etapasCiclo) ? item.etapasCiclo.length : 0;

    let setEtapas = this.etapasSelecionadas.get(idStr);
    if (!setEtapas) {
      setEtapas = new Set();
      this.etapasSelecionadas.set(idStr, setEtapas);
    }

    if (checado) {
      setEtapas.add(idx);
    } else {
      setEtapas.delete(idx);
    }

    if (setEtapas.size === 0) {
      this.etapasSelecionadas.delete(idStr);
      this.idsSelecionados.delete(idStr);
    } else if (totalEtapas > 0 && setEtapas.size === totalEtapas) {
      this.idsSelecionados.add(idStr);
    } else {
      this.idsSelecionados.delete(idStr);
    }

    this.renderizarListaAtividades();
    this.limparPrevia();
  }

  selecionarFiltradasTabela() {
    const lista = this.ctrl.itensFiltradosAtuais || [];
    this._selecionarListaCompleta(lista);
    this.renderizarListaAtividades();
    this.limparPrevia();
  }

  selecionarTodasBanco() {
    const lista = this.ctrl.bancoDados || [];
    this._selecionarListaCompleta(lista);
    this.renderizarListaAtividades();
    this.limparPrevia();
  }

  limparSelecaoAtividades() {
    this.idsSelecionados.clear();
    this.etapasSelecionadas.clear();
    this.renderizarListaAtividades();
    this.limparPrevia();
  }

  atualizarContadorAtividades() {
    const totalAtiv = (this.ctrl.bancoDados || []).length;
    const qtdAtiv = this._obterAtividadesComAlgumaSelecao();
    const qtdEtapas = this._contarEtapasSelecionadas();
    const texto = qtdEtapas > 0
      ? `${qtdAtiv}/${totalAtiv} ativ. • ${qtdEtapas} etapa(s)`
      : `${qtdAtiv} de ${totalAtiv} selecionadas`;
    this.ctrl._setText('badgeQtdAtividadesMassa', texto);

    const btnExp = document.getElementById('btnToggleExpandirEtapasMassa');
    if (btnExp) {
      const comEtapas = this._obterAtividadesVisiveis()
        .filter(it => Array.isArray(it.etapasCiclo) && it.etapasCiclo.length > 0)
        .map(it => String(it.id).trim());
      const algumaExpandida = comEtapas.some(id => this.atividadesExpandidas.has(id));
      btnExp.innerText = algumaExpandida ? 'Recolher etapas' : 'Expandir etapas';
    }
  }

  renderizarListaAtividades() {
    const container = document.getElementById('listaAtividadesMassa');
    if (!container) return;

    const scrollAnterior = container.scrollTop;
    const filtradas = this._obterAtividadesVisiveis();

    this.atualizarContadorAtividades();

    if (filtradas.length === 0) {
      container.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs">Nenhuma atividade ou etapa encontrada para a busca.</div>`;
      return;
    }

    container.innerHTML = filtradas.map(item => {
      const idStr = String(item.id).trim();
      const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
      const temEtapas = etapas.length > 0;
      const setEtapas = this.etapasSelecionadas.get(idStr);
      const qtdEtapasSel = setEtapas ? setEtapas.size : 0;

      const checado = temEtapas
        ? (qtdEtapasSel === etapas.length && etapas.length > 0)
        : this.idsSelecionados.has(idStr);
      const indeterminado = temEtapas && qtdEtapasSel > 0 && qtdEtapasSel < etapas.length;

      const expandida = temEtapas && this.atividadesExpandidas.has(idStr);

      const classePillEtapas = qtdEtapasSel === 0
        ? 'bg-slate-100 text-slate-500 border-slate-200'
        : (qtdEtapasSel === etapas.length
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-indigo-50 text-indigo-700 border-indigo-200');

      const htmlEtapas = expandida ? `
        <div class="bg-slate-50/80 border-t border-slate-100 divide-y divide-slate-100/90">
          ${etapas.map((et, idx) => {
            const etChecada = Boolean(setEtapas && setEtapas.has(idx));
            const etConcluida = Boolean(et.concluida || (et.dataEntrega && String(et.dataEntrega).trim() !== ''));
            const tituloEt = et.titulo ? ` — ${this.ctrl.escapeHtml(et.titulo)}` : '';
            const subEt = et.subetapa ? `<span class="text-[10px] text-slate-500 bg-white border border-slate-200 px-1.5 py-0.2 rounded shrink-0">${this.ctrl.escapeHtml(et.subetapa)}</span>` : '';
            const respEt = et.responsavel ? `<span class="text-[10px] text-slate-400 truncate max-w-[110px]" title="Responsável: ${this.ctrl.escapeHtml(et.responsavel)}">${this.ctrl.escapeHtml(et.responsavel)}</span>` : '';
            const dtProg = et.dataProgramada ? `<span class="text-[10px] font-mono text-slate-400 shrink-0">${this.ctrl.escapeHtml(this.ctrl.formatarDataBR(et.dataProgramada))}</span>` : '';
            const dtReplan = et.dataReplanejada ? `<span class="text-[10px] font-mono font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-1 py-0.2 rounded shrink-0" title="Dt Replanejada (consta como atraso)">Replan: ${this.ctrl.escapeHtml(this.ctrl.formatarDataBR(et.dataReplanejada))}</span>` : '';
            return `
              <label class="flex items-center justify-between gap-2 pl-9 pr-3 py-1.5 hover:bg-indigo-50/40 cursor-pointer transition select-none">
                <span class="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    ${etChecada ? 'checked' : ''}
                    onchange="app.atualizacaoMassaComponent.alternarEtapa('${this.ctrl.escapeAttrJs(idStr)}', ${idx}, this.checked)"
                    class="rounded text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
                  >
                  <span class="font-mono text-[10px] font-semibold text-slate-400 shrink-0">#${idx + 1}</span>
                  <span class="px-1.5 py-0.2 rounded text-[10px] font-semibold border ${this.ctrl.obterEstiloEtapa(et.nome)} shrink-0">${this.ctrl.escapeHtml(et.nome || 'Etapa')}</span>
                  ${subEt}
                  <span class="text-slate-700 text-[11px] truncate" title="${this.ctrl.escapeHtml((et.nome || '') + (et.titulo ? ' — ' + et.titulo : ''))}">${tituloEt ? tituloEt.slice(3) : '<span class="text-slate-400 italic">Sem título</span>'}</span>
                </span>
                <span class="flex items-center gap-2 shrink-0">
                  ${respEt}
                  ${dtProg}
                  ${dtReplan}
                  <span class="text-[10px] px-1.5 py-0.2 rounded font-medium border ${etConcluida ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : (et.dataReplanejada ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200')}">
                    ${etConcluida ? 'Concluída' : (et.dataReplanejada ? 'Replanejada' : 'Pendente')}
                  </span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      ` : '';

      return `
        <div>
          <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 hover:bg-slate-50 transition select-none">
            <div class="flex items-center gap-1.5 min-w-0 flex-1">
              ${temEtapas ? `
                <button
                  type="button"
                  onclick="app.atualizacaoMassaComponent.toggleExpandirAtividade('${this.ctrl.escapeAttrJs(idStr)}')"
                  class="w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition shrink-0 cursor-pointer"
                  title="${expandida ? 'Recolher etapas' : 'Expandir etapas'}"
                >
                  <i class="fa-solid ${expandida ? 'fa-chevron-down' : 'fa-chevron-right'} text-[10px]"></i>
                </button>
              ` : `<span class="w-5 h-5 shrink-0"></span>`}
              <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  ${checado ? 'checked' : ''}
                  ${indeterminado ? 'data-indeterminate="true"' : ''}
                  onchange="app.atualizacaoMassaComponent.alternarAtividade('${this.ctrl.escapeAttrJs(idStr)}', this.checked)"
                  class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
                >
                <span class="font-mono font-bold text-slate-700 text-[11px] shrink-0">#${this.ctrl.escapeHtml(idStr)}</span>
                <span class="text-slate-800 font-medium text-xs truncate" title="${this.ctrl.escapeHtml(item.titulo)}">${this.ctrl.escapeHtml(item.titulo)}</span>
              </label>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${temEtapas ? `
                <button
                  type="button"
                  onclick="app.atualizacaoMassaComponent.toggleExpandirAtividade('${this.ctrl.escapeAttrJs(idStr)}')"
                  class="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${classePillEtapas} hover:brightness-95 transition cursor-pointer"
                  title="Clique para selecionar etapas específicas desta atividade"
                >
                  ${qtdEtapasSel}/${etapas.length} ${etapas.length === 1 ? 'etapa' : 'etapas'}
                </button>
              ` : ''}
              <span class="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                ${this.ctrl.escapeHtml(this.ctrl.normalizarStatus(item.status))}
              </span>
            </div>
          </div>
          ${htmlEtapas}
        </div>
      `;
    }).join('');

    container.querySelectorAll('input[data-indeterminate="true"]').forEach(chk => {
      chk.indeterminate = true;
    });
    container.scrollTop = scrollAnterior;
  }

  // ================= CONSTRUTOR DE REGRAS DE × PARA =================
  adicionarRegra() {
    this.regras.push(this._criarRegraPadrao());
    this.renderizarRegras();
    this.limparPrevia();
  }

  removerRegra(index) {
    if (this.regras.length <= 1) return;
    this.regras.splice(index, 1);
    this.renderizarRegras();
    this.limparPrevia();
  }

  alterarNivelRegra(index, novoNivel) {
    const regra = this.regras[index];
    if (!regra) return;
    regra.nivel = novoNivel;
    const primeiroCampo = this._obterCatalogoCampos(novoNivel)[0];
    regra.campo = primeiroCampo.id;
    regra.de = '__QUALQUER__';
    regra.para = primeiroCampo.tipo === 'statusEtapa' ? 'Concluída' : '';
    this.renderizarRegras();
    this.limparPrevia();
  }

  alterarCampoRegra(index, novoCampo) {
    const regra = this.regras[index];
    if (!regra) return;
    regra.campo = novoCampo;
    regra.de = '__QUALQUER__';
    const meta = this._obterMetaCampo(regra.nivel, novoCampo);
    regra.para = meta.tipo === 'statusEtapa' ? 'Concluída' : '';
    this.renderizarRegras();
    this.limparPrevia();
  }

  alterarValorDeRegra(index, valor) {
    if (!this.regras[index]) return;
    this.regras[index].de = valor;
    this.limparPrevia();
  }

  alterarValorParaRegra(index, valor) {
    if (!this.regras[index]) return;
    this.regras[index].para = valor;
    this.limparPrevia();
  }

  renderizarRegras() {
    const container = document.getElementById('containerRegrasMassa');
    if (!container) return;

    container.innerHTML = this.regras.map((regra, idx) => {
      const catalogo = this._obterCatalogoCampos(regra.nivel);
      const meta = this._obterMetaCampo(regra.nivel, regra.campo);
      const opcoesDe = this._obterOpcoesCampo(meta, true, regra.nivel);
      const opcoesPara = this._obterOpcoesCampo(meta, false, regra.nivel);

      let htmlInputPara = '';
      if (meta.tipo === 'statusEtapa' || meta.tipo === 'select') {
        htmlInputPara = `
          <select
            onchange="app.atualizacaoMassaComponent.alterarValorParaRegra(${idx}, this.value)"
            class="w-full px-2 py-1.5 border border-emerald-300 rounded-lg text-xs bg-white text-slate-800 font-medium outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
          >
            <option value="">-- Limpar campo (vazio) --</option>
            ${opcoesPara.map(op => `
              <option value="${this.ctrl.escapeAttrJs(op)}" ${regra.para === op ? 'selected' : ''}>${this.ctrl.escapeHtml(op)}</option>
            `).join('')}
          </select>
        `;
      } else if (meta.tipo === 'date') {
        htmlInputPara = `
          <input
            type="date"
            value="${this.ctrl.escapeAttrJs(regra.para || '')}"
            onchange="app.atualizacaoMassaComponent.alterarValorParaRegra(${idx}, this.value)"
            class="w-full px-2 py-1.5 border border-emerald-300 rounded-lg text-xs font-mono bg-white text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
        `;
      } else {
        htmlInputPara = `
          <input
            type="text"
            value="${this.ctrl.escapeHtml(regra.para || '')}"
            oninput="app.atualizacaoMassaComponent.alterarValorParaRegra(${idx}, this.value)"
            placeholder="Novo valor (vazio para limpar)..."
            class="w-full px-2.5 py-1.5 border border-emerald-300 rounded-lg text-xs bg-white text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
        `;
      }

      return `
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-bold text-slate-700">Regra #${idx + 1}</span>
            ${this.regras.length > 1 ? `
              <button
                type="button"
                onclick="app.atualizacaoMassaComponent.removerRegra(${idx})"
                class="text-slate-400 hover:text-rose-600 text-[11px] px-1.5 py-0.5 rounded hover:bg-rose-50 transition cursor-pointer"
                title="Remover regra"
              >
                <i class="fa-solid fa-trash-can"></i>
              </button>
            ` : ''}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div class="sm:col-span-2">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Nível</label>
              <select
                onchange="app.atualizacaoMassaComponent.alterarNivelRegra(${idx}, this.value)"
                class="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 font-semibold cursor-pointer outline-none"
              >
                <option value="atividade" ${regra.nivel === 'atividade' ? 'selected' : ''}>Atividade</option>
                <option value="etapa" ${regra.nivel === 'etapa' ? 'selected' : ''}>Etapa</option>
              </select>
            </div>

            <div class="sm:col-span-3">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">Campo</label>
              <select
                onchange="app.atualizacaoMassaComponent.alterarCampoRegra(${idx}, this.value)"
                class="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 font-medium cursor-pointer outline-none"
              >
                ${catalogo.map(c => `
                  <option value="${c.id}" ${regra.campo === c.id ? 'selected' : ''}>${this.ctrl.escapeHtml(c.rotulo)}</option>
                `).join('')}
              </select>
            </div>

            <div class="sm:col-span-3">
              <label class="block text-[10px] font-semibold text-slate-500 mb-1">De (Valor atual)</label>
              <select
                onchange="app.atualizacaoMassaComponent.alterarValorDeRegra(${idx}, this.value)"
                class="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 cursor-pointer outline-none"
              >
                <option value="__QUALQUER__" ${regra.de === '__QUALQUER__' ? 'selected' : ''}>Qualquer valor</option>
                <option value="__VAZIO__" ${regra.de === '__VAZIO__' ? 'selected' : ''}>(Vazio / Não preenchido)</option>
                ${opcoesDe.map(op => `
                  <option value="${this.ctrl.escapeAttrJs(op)}" ${regra.de === op ? 'selected' : ''}>${this.ctrl.escapeHtml(op)}</option>
                `).join('')}
              </select>
            </div>

            <div class="sm:col-span-4">
              <label class="block text-[10px] font-semibold text-emerald-700 mb-1">Para (Novo valor)</label>
              ${htmlInputPara}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ================= SIMULAÇÃO E APLICAÇÃO =================
  limparPrevia() {
    this.ultimaSimulacao = null;
    const box = document.getElementById('boxPreviaMassa');
    const btnAplicar = document.getElementById('btnConfirmarAtualizacaoMassa');
    if (box) box.classList.add('hidden');
    if (btnAplicar) btnAplicar.disabled = true;
  }

  _valorAtualFormatado(objeto, meta) {
    if (meta.tipo === 'statusEtapa') {
      const conc = Boolean(objeto.concluida || (objeto.dataEntrega && String(objeto.dataEntrega).trim() !== ''));
      return conc ? 'Concluída' : 'Pendente';
    }
    return String(objeto[meta.id] || '').trim();
  }

  _regraBate(valorAtual, condicaoDe) {
    if (condicaoDe === '__QUALQUER__') return true;
    if (condicaoDe === '__VAZIO__') return valorAtual === '';
    return valorAtual.toLowerCase() === String(condicaoDe || '').trim().toLowerCase();
  }

  simularAtualizacao() {
    if (this.idsSelecionados.size === 0 && this._contarEtapasSelecionadas() === 0) {
      this.ctrl.exibirToast('Selecione pelo menos uma atividade ou etapa.', 'erro');
      return;
    }

    const banco = this.ctrl.bancoDados || [];
    const alteracoes = [];
    const idsAfetados = new Set();

    banco.forEach(item => {
      const idStr = String(item.id).trim();
      const atividadeSelecionada = this.idsSelecionados.has(idStr);
      const setEtapas = this.etapasSelecionadas.get(idStr);
      if (!atividadeSelecionada && (!setEtapas || setEtapas.size === 0)) return;

      this.regras.forEach(regra => {
        const meta = this._obterMetaCampo(regra.nivel, regra.campo);
        const novoValor = String(regra.para || '').trim();

        if (regra.nivel === 'atividade') {
          if (!atividadeSelecionada) return;
          const atual = this._valorAtualFormatado(item, meta);
          if (this._regraBate(atual, regra.de) && atual !== novoValor) {
            idsAfetados.add(idStr);
            alteracoes.push({
              id: idStr,
              titulo: item.titulo,
              alvo: 'Atividade',
              campo: meta.rotulo,
              de: atual || '(vazio)',
              para: novoValor || '(vazio)'
            });
          }
        } else {
          if (!setEtapas || setEtapas.size === 0) return;
          const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
          etapas.forEach((et, idxEt) => {
            if (!setEtapas.has(idxEt)) return;
            const atual = this._valorAtualFormatado(et, meta);
            if (this._regraBate(atual, regra.de) && atual !== novoValor) {
              idsAfetados.add(idStr);
              const sufixoTitulo = et.titulo ? ` — ${et.titulo}` : '';
              alteracoes.push({
                id: idStr,
                titulo: item.titulo,
                alvo: `Etapa #${idxEt + 1} (${et.nome || ''}${sufixoTitulo})`,
                campo: meta.rotulo,
                de: atual || '(vazio)',
                para: novoValor || '(vazio)'
              });
            }
          });
        }
      });
    });

    this.ultimaSimulacao = { alteracoes, idsAfetados: Array.from(idsAfetados) };

    const box = document.getElementById('boxPreviaMassa');
    const resumo = document.getElementById('resumoPreviaMassa');
    const listaEl = document.getElementById('listaPreviaMassa');
    const btnAplicar = document.getElementById('btnConfirmarAtualizacaoMassa');

    if (box) box.classList.remove('hidden');

    if (alteracoes.length === 0) {
      if (resumo) resumo.innerText = 'Nenhuma alteração encontrada com as regras e atividades selecionadas.';
      if (listaEl) listaEl.innerHTML = '';
      if (btnAplicar) btnAplicar.disabled = true;
      return;
    }

    if (resumo) {
      resumo.innerText = `${alteracoes.length} alteração(ões) prevista(s) em ${idsAfetados.size} atividade(s).`;
    }
    if (listaEl) {
      const limiteExibicao = alteracoes.slice(0, 40);
      listaEl.innerHTML = limiteExibicao.map(a => `
        <div class="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200/80 rounded-lg text-[11px]">
          <div class="min-w-0">
            <span class="font-mono font-bold text-slate-800">#${this.ctrl.escapeHtml(a.id)}</span>
            <span class="text-slate-500 mx-1">•</span>
            <span class="font-semibold text-slate-700">${this.ctrl.escapeHtml(a.alvo)}</span>
            <span class="text-slate-400 mx-1">—</span>
            <span class="text-slate-600">${this.ctrl.escapeHtml(a.campo)}</span>
          </div>
          <div class="flex items-center gap-1.5 font-mono text-[10px] shrink-0">
            <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 line-through">${this.ctrl.escapeHtml(a.de)}</span>
            <i class="fa-solid fa-arrow-right text-emerald-600 text-[9px]"></i>
            <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">${this.ctrl.escapeHtml(a.para)}</span>
          </div>
        </div>
      `).join('') + (alteracoes.length > 40 ? `<div class="text-center text-[10px] text-slate-400 pt-1">... e mais ${alteracoes.length - 40} alteração(ões).</div>` : '');
    }
    if (btnAplicar) btnAplicar.disabled = false;
  }

  async aplicarAtualizacao() {
    if (!this.ultimaSimulacao || this.ultimaSimulacao.alteracoes.length === 0) {
      this.ctrl.exibirToast('Execute a simulação antes de aplicar.', 'info');
      return;
    }

    const hojeISO = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
    const itensAlterados = [];

    (this.ctrl.bancoDados || []).forEach(item => {
      const idStr = String(item.id).trim();
      const atividadeSelecionada = this.idsSelecionados.has(idStr);
      const setEtapas = this.etapasSelecionadas.get(idStr);
      if (!atividadeSelecionada && (!setEtapas || setEtapas.size === 0)) return;

      let mudouItem = false;
      let mudouEtapa = false;

      this.regras.forEach(regra => {
        const meta = this._obterMetaCampo(regra.nivel, regra.campo);
        const novoValor = String(regra.para || '').trim();

        if (regra.nivel === 'atividade') {
          if (!atividadeSelecionada) return;
          const atual = this._valorAtualFormatado(item, meta);
          if (this._regraBate(atual, regra.de) && atual !== novoValor) {
            item[meta.id] = meta.id === 'status' ? this.ctrl.normalizarStatus(novoValor) : novoValor;
            mudouItem = true;
          }
        } else {
          if (!setEtapas || setEtapas.size === 0) return;
          const etapas = Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
          etapas.forEach((et, idxEt) => {
            if (!setEtapas.has(idxEt)) return;
            const atual = this._valorAtualFormatado(et, meta);
            if (this._regraBate(atual, regra.de) && atual !== novoValor) {
              if (meta.tipo === 'statusEtapa') {
                const marcarConcluida = novoValor === 'Concluída';
                et.concluida = marcarConcluida;
                if (marcarConcluida && !et.dataEntrega) et.dataEntrega = hojeISO;
                if (!marcarConcluida) et.dataEntrega = '';
              } else {
                et[meta.id] = novoValor;
                if (meta.id === 'dataEntrega') {
                  et.concluida = Boolean(novoValor);
                }
              }
              mudouItem = true;
              mudouEtapa = true;
            }
          });
        }
      });

      if (mudouEtapa) {
        this.ctrl.recalcularProgressoItem(item);
        const etapaAtiva = (item.etapasCiclo || []).find(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== '')) || (item.etapasCiclo || [])[(item.etapasCiclo || []).length - 1];
        if (etapaAtiva) {
          item.etapaDataInicio = etapaAtiva.dataInicio || '';
          item.etapaInicio = etapaAtiva.dataProgramada || '';
          item.etapaReplanejada = etapaAtiva.dataReplanejada || '';
          item.etapaFim = etapaAtiva.dataEntrega || '';
        }
        const todasConc = (item.etapasCiclo || []).length > 0 &&
          item.etapasCiclo.every(e => Boolean(e.concluida || (e.dataEntrega && String(e.dataEntrega).trim() !== '')));
        if (todasConc && this.ctrl.normalizarStatus(item.status) !== 'Concluído') {
          item.status = 'Concluído';
          item.progresso = 100;
        }
      }

      if (mudouItem) itensAlterados.push(item);
    });

    if (itensAlterados.length === 0) return;

    const btnAplicar = document.getElementById('btnConfirmarAtualizacaoMassa');
    if (btnAplicar) btnAplicar.disabled = true;

    let salvo = false;
    try {
      salvo = await this.ctrl.salvarLoteAtividadesCloud(itensAlterados);
    } finally {
      if (btnAplicar && !salvo) btnAplicar.disabled = false;
    }

    if (!salvo) return;

    this.fecharModal();
    this.ctrl.atualizarListasDeFiltro();
    this.ctrl.aplicarFiltros(false);
    this.ctrl.atualizarPainelExecutivo();
    this.ctrl.renderizarRoadmap();
    this.ctrl.exibirToast(`${itensAlterados.length} atividade(s) atualizada(s) em massa com sucesso!`, 'sucesso');
  }
}

window.AtualizacaoMassaComponent = AtualizacaoMassaComponent;