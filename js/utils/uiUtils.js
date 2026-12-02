// js/utils/uiUtils.js
const UiUtils = {
  setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
  },

  setValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  escapeAttrJs(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;')
      .replace(/\r/g, '')
      .replace(/\n/g, '\\n');
  },

  gerarBadgePrioridade(p) {
    if (!p) return '--';
    if (p.includes('P0')) return '<span class="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200/90 px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>P0 - Crítica</span>';
    if (p.includes('P1')) return '<span class="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200/90 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>P1 - Alta</span>';
    if (p.includes('P2')) return '<span class="inline-flex items-center gap-1 bg-sky-50 text-sky-700 border border-sky-200/90 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>P2 - Média</span>';
    return '<span class="inline-flex items-center gap-1 bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded text-[10px] whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>P3 - Baixa</span>';
  },

  gerarBadgeStatus(s, normalizarStatusFn = null) {
    const norm = typeof normalizarStatusFn === 'function'
      ? normalizarStatusFn(s)
      : (window.DataUtils ? window.DataUtils.normalizarStatus(s) : String(s || 'Não iniciado'));
    if (norm === 'Concluído') return '<span class="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"><i class="fa-solid fa-check text-[9px]"></i>Concluído</span>';
    if (norm === 'Em Andamento') return '<span class="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>Em Andamento</span>';
    if (norm === 'Bloqueado') return '<span class="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap"><i class="fa-solid fa-ban text-[9px]"></i>Bloqueado</span>';
    if (norm === 'Em Revisão') return '<span class="inline-flex items-center gap-1 bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded text-[10px] whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-purple-500"></span>Em Revisão</span>';
    if (norm === 'Cancelado') {
      return '<span class="inline-flex items-center gap-1 bg-slate-100 text-slate-600 border border-slate-300 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap"><i class="fa-solid fa-xmark text-[9px] text-slate-500"></i>Cancelado</span>';
    }
    return `<span class="inline-flex items-center gap-1 bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[10px] whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>${this.escapeHtml(norm)}</span>`;
  },

  obterEstiloEtapa(etapa) {
    const estilos = {
      'Planejamento': 'bg-sky-50 text-sky-700 border-sky-200',
      'Dev': 'bg-blue-50 text-blue-700 border-blue-200',
      'QA': 'bg-amber-50 text-amber-700 border-amber-200',
      'UAT': 'bg-purple-50 text-purple-700 border-purple-200',
      'Ag Produção': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'Em produção': 'bg-emerald-100 text-emerald-800 border-emerald-300'
    };
    return estilos[etapa] || 'bg-slate-100 text-slate-700 border-slate-200';
  },

  obterEstiloDotStatus(status, normalizarStatusFn = null) {
    const norm = typeof normalizarStatusFn === 'function'
      ? normalizarStatusFn(status)
      : (window.DataUtils ? window.DataUtils.normalizarStatus(status) : String(status || ''));
    if (norm === 'Concluído') return { texto: 'text-emerald-700', dot: 'bg-emerald-500' };
    if (norm === 'Em Andamento') return { texto: 'text-blue-700', dot: 'bg-blue-500' };
    if (norm === 'Bloqueado') return { texto: 'text-rose-700', dot: 'bg-rose-500' };
    if (norm === 'Em Revisão') return { texto: 'text-purple-700', dot: 'bg-purple-500' };
    if (norm === 'Não iniciado') return { texto: 'text-slate-600', dot: 'bg-slate-400' };
    if (norm === 'Cancelado') return { texto: 'text-slate-500', dot: 'bg-slate-400' };
    return { texto: 'text-indigo-700', dot: 'bg-indigo-500' };
  },

  obterEstiloDotPrioridade(prio) {
    const p = String(prio || '').toUpperCase();
    if (p.includes('P0') || p.includes('CRÍT') || p.includes('CRIT')) return { texto: 'text-rose-700', dot: 'bg-rose-500' };
    if (p.includes('P1') || p.includes('ALT')) return { texto: 'text-amber-700', dot: 'bg-amber-500' };
    if (p.includes('P2') || p.includes('MÉD') || p.includes('MED')) return { texto: 'text-sky-700', dot: 'bg-sky-500' };
    if (p.includes('P3') || p.includes('BAIX')) return { texto: 'text-slate-600', dot: 'bg-slate-400' };
    return { texto: 'text-indigo-700', dot: 'bg-indigo-500' };
  },

  obterCorDotEtapa(etapa) {
    if (!etapa) return 'bg-slate-400';
    const e = String(etapa).toLowerCase();
    if (e.includes('planej')) return 'bg-sky-500';
    if (e.includes('não') || e.includes('nao')) return 'bg-slate-400';
    if (e.includes('dev')) return 'bg-blue-500';
    if (e.includes('qa')) return 'bg-amber-500';
    if (e.includes('uat')) return 'bg-purple-500';
    if (e.includes('ag')) return 'bg-emerald-500';
    if (e.includes('produ') || e.includes('conclu')) return 'bg-emerald-600';
    return 'bg-slate-400';
  },

  obterCorBarraEtapa(etapa) {
    if (!etapa) return 'bg-slate-400';
    const e = String(etapa).toLowerCase();
    if (e.includes('planej')) return 'bg-sky-500';
    if (e.includes('não') || e.includes('nao')) return 'bg-slate-400';
    if (e.includes('dev')) return 'bg-blue-500';
    if (e.includes('qa')) return 'bg-amber-500';
    if (e.includes('uat')) return 'bg-purple-500';
    if (e.includes('ag')) return 'bg-emerald-500';
    if (e.includes('produ') || e.includes('conclu')) return 'bg-emerald-600';
    return 'bg-emerald-500';
  },

  /**
   * Atualiza um array de multisseleção onde [] significa "todos ativos" e [sentinelaVazio] significa "nenhum".
   */
  alternarItemMultiselecao(selecionados, todos, valor, checado, sentinelaVazio = 'NENHUM') {
    let atual = Array.isArray(selecionados) ? [...selecionados] : [];
    const listaTodos = Array.isArray(todos) ? todos : [];

    if (atual.length === 0) {
      if (!checado) {
        atual = listaTodos.filter(item => item !== valor);
        if (atual.length === 0) atual = [sentinelaVazio];
      }
      return atual;
    }

    if (checado) {
      atual = atual.filter(item => item !== sentinelaVazio);
      if (!atual.includes(valor)) atual.push(valor);
      if (listaTodos.length > 0 && atual.length >= listaTodos.length) {
        return [];
      }
      return atual;
    }

    atual = atual.filter(item => item !== valor);
    return atual.length === 0 ? [sentinelaVazio] : atual;
  },

  /**
   * Formata rótulo resumido, contador e tooltip para dropdowns multisseleção.
   */
  formatarRotuloMultiselecao(selecionados, todos, opcoes = {}) {
    const {
      sentinelaVazio = 'NENHUM',
      rotuloTodos = 'Todos',
      rotuloNenhum = 'Nenhum',
      sufixoAtivos = 'ativos',
      sufixoSelecionado = 'selecionado',
      sufixoSelecionados = 'selecionados',
      abreviarItem = null
    } = opcoes;

    const sel = Array.isArray(selecionados) ? selecionados : [];
    const listaTodos = Array.isArray(todos) ? todos : [];
    const formatar = typeof abreviarItem === 'function' ? abreviarItem : (v => v);

    if (sel.length === 0 || (listaTodos.length > 0 && sel.length >= listaTodos.length)) {
      return {
        texto: rotuloTodos,
        qtdTexto: `${rotuloTodos} ${sufixoAtivos} (${listaTodos.length})`,
        tooltip: `${rotuloTodos} ${sufixoAtivos}`
      };
    }
    if (sel.includes(sentinelaVazio)) {
      return {
        texto: rotuloNenhum,
        qtdTexto: `0 ${sufixoAtivos}`,
        tooltip: rotuloNenhum
      };
    }
    if (sel.length === 1) {
      return {
        texto: formatar(sel[0]),
        qtdTexto: `1 ${sufixoSelecionado}`,
        tooltip: sel[0]
      };
    }
    if (sel.length === 2) {
      return {
        texto: sel.map(formatar).join(', '),
        qtdTexto: `2 ${sufixoSelecionados}`,
        tooltip: sel.join(', ')
      };
    }
    return {
      texto: `${sel.length} sel.`,
      qtdTexto: `${sel.length} ${sufixoSelecionados}`,
      tooltip: sel.join(', ')
    };
  },

  gerarOpcoesSubetapas(configuracoes, valorSelecionado = '') {
    const lista = Array.isArray(configuracoes?.subetapas)
      ? [...configuracoes.subetapas]
      : [];
    if (valorSelecionado && !lista.includes(valorSelecionado)) {
      lista.push(valorSelecionado);
    }
    return '<option value="">Sem subetapa</option>' +
      lista.map(sub => `
        <option value="${this.escapeHtml(sub)}" ${sub === valorSelecionado ? 'selected' : ''}>
          ${this.escapeHtml(sub)}
        </option>
      `).join('');
  }
};

window.UiUtils = UiUtils;
