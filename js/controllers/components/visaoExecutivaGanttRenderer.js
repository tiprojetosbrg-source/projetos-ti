// js/controllers/components/visaoExecutivaGanttRenderer.js
const VisaoExecutivaGanttRenderer = {
  gerarHtmlGanttDetalhado(itens) {
      try {
        if (!itens || itens.length === 0) {
          return `
            <div class="py-16 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl p-6">
              <i class="fa-regular fa-calendar-xmark text-2xl text-slate-300 mb-2"></i>
              <p class="text-xs">Nenhuma atividade localizada com os filtros selecionados para o cronograma detalhado.</p>
            </div>
          `;
        }

        const parseISO = (val, padraoFim = false) => {
          if (!val) return null;
          const s = String(val).trim();
          if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
            const [a, m, d] = s.slice(0, 10).split('-').map(Number);
            const dt = new Date(a, m - 1, d);
            return isNaN(dt.getTime()) ? null : dt;
          }
          if (/^\d{4}-\d{1,2}$/.test(s)) {
            const [a, m] = s.split('-').map(Number);
            const d = padraoFim ? new Date(a, m, 0).getDate() : 1;
            const dt = new Date(a, m - 1, d);
            return isNaN(dt.getTime()) ? null : dt;
          }
          if (this.ctrl && typeof this.ctrl.parseData === 'function') {
            const parsed = this.ctrl.parseData(s);
            return (parsed && !isNaN(parsed.getTime())) ? parsed : null;
          }
          const dObj = new Date(s);
          return isNaN(dObj.getTime()) ? null : dObj;
        };

        const hoje = new Date();
        let minTime = Infinity;
        let maxTime = -Infinity;
        const todasProcessadas = [];

        itens.forEach(item => {
          const dIni = parseISO(item.prazoInicio, false) || parseISO(item.etapaDataInicio, false) || parseISO(item.prazo, false) || hoje;
          const dFim = parseISO(item.prazo, true) || parseISO(item.conclusao, true) || dIni || hoje;
          const tIni = dIni.getTime();
          const tFim = dFim.getTime() >= tIni ? dFim.getTime() : tIni + 86400000;

          todasProcessadas.push({
            item,
            dIni,
            dFim,
            tIni,
            tFim,
            checado: this.atividadesGanttSelecionadas.has(String(item.id))
          });
        });

        const itensAtivos = todasProcessadas.filter(x => x.checado);
        const baseParaEscala = itensAtivos.length > 0 ? itensAtivos : todasProcessadas;
        baseParaEscala.forEach(obj => {
          if (obj.tIni < minTime) minTime = obj.tIni;
          if (obj.tFim > maxTime) maxTime = obj.tFim;
          const etapasObj = Array.isArray(obj.item?.etapasCiclo) ? obj.item.etapasCiclo : [];
          etapasObj.forEach(et => {
            const dtReplan = parseISO(et.dataReplanejada, true);
            if (dtReplan && dtReplan.getTime() > maxTime) maxTime = dtReplan.getTime();
          });
        });

        if (minTime === Infinity || maxTime === -Infinity) {
          minTime = hoje.getTime();
          maxTime = minTime + 30 * 86400 * 1000;
        }
        if (maxTime - minTime < 1000 * 60 * 60 * 24 * 30) {
          maxTime = minTime + 1000 * 60 * 60 * 24 * 30;
        }

        const dStart = new Date(minTime);
        dStart.setDate(1);
        const dEnd = new Date(maxTime);
        dEnd.setMonth(dEnd.getMonth() + 1);
        dEnd.setDate(0);
        const rangeTotal = Math.max(86400000, dEnd.getTime() - dStart.getTime());

        const mesesCabecalho = [];
        const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        let cursor = new Date(dStart.getFullYear(), dStart.getMonth(), 1);
        let iteracoesSeguranca = 0;
        while (cursor <= dEnd && iteracoesSeguranca < 48) {
          iteracoesSeguranca++;
          const mesIdx = cursor.getMonth();
          const anoNum = cursor.getFullYear();
          const inicioMes = new Date(anoNum, mesIdx, 1).getTime();
          const fimMes = new Date(anoNum, mesIdx + 1, 0, 23, 59, 59).getTime();
          const leftPct = Math.max(0, ((inicioMes - dStart.getTime()) / rangeTotal) * 100);
          const widthPct = Math.min(100 - leftPct, ((fimMes - inicioMes) / rangeTotal) * 100);
          mesesCabecalho.push({
            rotulo: `${nomesMeses[mesIdx]}/${String(anoNum).slice(2)}`,
            leftPct: leftPct.toFixed(2),
            widthPct: widthPct.toFixed(2)
          });
          cursor.setMonth(cursor.getMonth() + 1);
        }

        const hojeLimpo = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        const hojeMs = hojeLimpo.getTime();
        const mostrarLinhaHoje = hojeMs >= dStart.getTime() && hojeMs <= dEnd.getTime();
        const hojeLeftPct = mostrarLinhaHoje
          ? Math.max(0, Math.min(100, ((hojeMs - dStart.getTime()) / rangeTotal) * 100)).toFixed(2)
          : null;
        const larguraTimelineMin = Math.max(360, mesesCabecalho.length * 56);

        return `
          <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
            <div class="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2.5">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-xl bg-indigo-700 text-white flex items-center justify-center text-xs shadow-xs shrink-0">
                  <i class="fa-solid fa-code-branch"></i>
                </div>
                <div>
                  <h4 class="font-bold text-sm text-slate-900 leading-tight">Gantt com Detalhamento de Etapas</h4>
                  <p class="text-[11px] text-slate-500">
                    Exibindo <strong>${itensAtivos.length} de ${todasProcessadas.length}</strong> iniciativa(s) selecionada(s) no Slide 2
                  </p>
                </div>
              </div>
              <div class="flex items-center flex-wrap gap-2">
                <div class="flex items-center flex-wrap gap-2.5 text-[10px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl">
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-emerald-600"></span> Etapa Concluída</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-slate-400"></span> Pendente</span>
                  <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-rose-500"></span> Atrasada</span>
                  ${mostrarLinhaHoje ? '<span class="inline-flex items-center gap-1 text-rose-600 font-semibold"><span class="w-0.5 h-2.5 bg-rose-500 inline-block"></span> Hoje</span>' : ''}
                </div>
                <button 
                  type="button" 
                  onclick="app.visaoExecutivaComponent.toggleExpandirTodasEtapasGantt(true)" 
                  class="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-indigo-700 shadow-2xs transition active:scale-95 cursor-pointer"
                >
                  <i class="fa-solid fa-angles-down text-[10px] mr-1"></i> Expandir
                </button>
                <button 
                  type="button" 
                  onclick="app.visaoExecutivaComponent.toggleExpandirTodasEtapasGantt(false)" 
                  class="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 shadow-2xs transition active:scale-95 cursor-pointer"
                >
                  <i class="fa-solid fa-angles-up text-[10px] mr-1"></i> Recolher
                </button>
              </div>
            </div>

            ${itensAtivos.length === 0 ? `
              <div class="py-12 text-center text-slate-400 bg-slate-50/60 border border-dashed border-slate-200 rounded-xl space-y-1">
                <i class="fa-regular fa-eye-slash text-xl text-slate-300"></i>
                <p class="text-xs font-medium text-slate-600">Nenhuma iniciativa marcada no Slide 2.</p>
                <p class="text-[11px] text-slate-400">Marque as iniciativas desejadas na aba <strong>2. Cronograma Gantt</strong> para visualizar suas etapas aqui.</p>
              </div>
            ` : `
              <div class="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                <div style="min-width: ${larguraTimelineMin + 420}px;">
                  <div class="flex border-b border-slate-200 bg-slate-100/90 text-[10px] uppercase tracking-wider font-bold text-slate-600 select-none">
                    <div class="w-64 sm:w-80 p-2.5 border-r border-slate-200 shrink-0">Iniciativa / Etapa</div>
                    <div class="w-24 p-2.5 text-center border-r border-slate-200 shrink-0">Período</div>
                    <div class="w-16 p-2.5 text-center border-r border-slate-200 shrink-0">Prog.</div>
                    <div class="flex-1 relative h-9">
                      ${mesesCabecalho.map(m => `
                        <div 
                          style="left: ${m.leftPct}%; width: ${m.widthPct}%;" 
                          class="absolute top-0 bottom-0 border-r border-slate-200/80 flex items-center justify-center font-mono text-[10px] font-semibold text-slate-600 truncate px-0.5"
                        >
                          ${m.rotulo}
                        </div>
                      `).join('')}
                      ${mostrarLinhaHoje ? `
                        <div style="left: ${hojeLeftPct}%;" class="absolute top-0 bottom-0 border-l-2 border-rose-500 z-20 pointer-events-none" title="Hoje">
                          <span class="absolute top-0.5 -translate-x-1/2 px-1 py-0.2 rounded bg-rose-600 text-white text-[8px] font-bold uppercase tracking-wider shadow-2xs">Hoje</span>
                        </div>
                      ` : ''}
                    </div>
                  </div>

                  <div class="divide-y divide-slate-100 bg-white">
                    ${todasProcessadas.map(obj => {
                      const it = obj.item;
                      const isSelecionado = obj.checado;
                      if (!isSelecionado) return '';

                      const leftPct = Math.max(0, Math.min(97, ((obj.tIni - dStart.getTime()) / rangeTotal) * 100));
                      const rightPct = Math.max(leftPct + 3, Math.min(100, ((obj.tFim - dStart.getTime()) / rangeTotal) * 100));
                      const widthPct = Math.max(3, rightPct - leftPct);
                      const progresso = Math.min(100, Math.max(0, parseInt(it.progresso, 10) || 0));
                      const statusNorm = this.ctrl.normalizarStatus(it.status);
                      const isConcluido = statusNorm === 'Concluído';

                      let corBarra = 'bg-blue-600';
                      if (isConcluido) corBarra = 'bg-emerald-600';
                      else if (statusNorm === 'Bloqueado') corBarra = 'bg-amber-500';
                      else if (it.prioridade && it.prioridade.includes('P0')) corBarra = 'bg-rose-600';

                      const dtIniStr = this.ctrl.formatarDataBR(it.prazoInicio || '');
                      const dtFimStr = this.ctrl.formatarDataBR(it.prazo || '');

                      const etapas = (it.etapasCiclo && Array.isArray(it.etapasCiclo) && it.etapasCiclo.length > 0)
                        ? it.etapasCiclo
                        : [];
                      const temEtapas = etapas.length > 0;
                      const isExpandido = this.etapasExpandidasGantt.has(String(it.id));
                      const exibirTituloNaBarra = widthPct >= 14;

                      return `
                        <!-- Linha Mestre da Iniciativa -->
                        <div class="gantt-row flex items-center text-xs hover:bg-indigo-50/30 transition ${isExpandido ? 'bg-indigo-50/20' : 'bg-white'}">
                          <div class="w-64 sm:w-80 px-2.5 py-2 border-r border-slate-200/80 shrink-0 flex items-center gap-2 min-w-0">
                            ${temEtapas ? `
                              <button 
                                type="button" 
                                onclick="app.visaoExecutivaComponent.toggleExpandirEtapasGantt('${this.ctrl.escapeAttrJs(it.id)}', event)"
                                class="w-5 h-5 rounded-md hover:bg-indigo-100 text-slate-500 hover:text-indigo-700 transition inline-flex items-center justify-center shrink-0 cursor-pointer"
                                title="${isExpandido ? 'Recolher etapas' : 'Expandir etapas'}"
                              >
                                <i class="fa-solid ${isExpandido ? 'fa-chevron-down text-indigo-600' : 'fa-chevron-right text-[10px]'}"></i>
                              </button>
                            ` : '<span class="w-5 shrink-0"></span>'}
                            <span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 shrink-0">
                              #${this.ctrl.escapeHtml(it.id)}
                            </span>
                            <span class="font-semibold text-slate-900 truncate block text-[11px] flex-1" title="${this.ctrl.escapeHtml(it.titulo)}">
                              ${this.ctrl.escapeHtml(it.titulo)}
                            </span>
                            ${temEtapas ? `<span class="text-[9px] font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 px-1.5 py-0.2 rounded-md shrink-0 whitespace-nowrap" title="${etapas.length} etapa(s)">${etapas.length} et.</span>` : ''}
                          </div>
                          <div class="w-24 px-1.5 py-2 text-center font-mono text-[10px] text-slate-600 border-r border-slate-200/80 shrink-0 leading-tight">
                            <div>${dtIniStr}</div>
                            <div class="text-slate-400">${dtFimStr}</div>
                          </div>
                          <div class="w-16 p-2 text-center font-mono text-[11px] font-bold border-r border-slate-200/80 shrink-0 ${isConcluido ? 'text-emerald-700' : 'text-slate-700'}">
                            ${progresso}%
                          </div>
                          <div class="flex-1 relative h-10 flex items-center">
                            ${mesesCabecalho.map(m => `
                              <div style="left: ${m.leftPct}%;" class="absolute top-0 bottom-0 border-r border-slate-100 pointer-events-none"></div>
                            `).join('')}
                            ${mostrarLinhaHoje ? `
                              <div style="left: ${hojeLeftPct}%;" class="absolute top-0 bottom-0 border-l border-dashed border-rose-400/80 z-20 pointer-events-none"></div>
                            ` : ''}
                            <div 
                              style="left: ${leftPct.toFixed(2)}%; width: ${widthPct.toFixed(2)}%;" 
                              class="absolute z-10 h-6 rounded-md ${corBarra} text-white shadow-xs flex items-center ${exibirTituloNaBarra ? 'justify-between px-2' : 'justify-center px-1'} overflow-hidden select-none"
                              title="${this.ctrl.escapeHtml(it.titulo)} — ${dtIniStr} até ${dtFimStr} (${progresso}%)"
                            >
                              <div class="absolute inset-y-0 left-0 bg-white/20 pointer-events-none" style="width: ${progresso}%"></div>
                              ${exibirTituloNaBarra ? `<span class="text-[10px] font-medium truncate relative z-10 pr-1.5">${this.ctrl.escapeHtml(it.titulo)}</span>` : ''}
                              <span class="text-[9px] font-mono font-bold relative z-10 shrink-0">${progresso}%</span>
                            </div>
                          </div>
                        </div>

                        <!-- Sub-linhas das Etapas (quando expandido) -->
                        ${(isExpandido && temEtapas) ? etapas.map((etapa) => {
                          const subIni = parseISO(etapa.dataInicio || etapa.dataProgramada || it.prazoInicio, false) || obj.dIni;
                          const subFim = parseISO(etapa.dataEntrega || etapa.dataReplanejada || etapa.dataProgramada || it.prazo, true) || subIni;
                          const subTIni = subIni.getTime();
                          const subTFim = subFim.getTime() >= subTIni ? subFim.getTime() : subTIni + 86400000;

                          const sLeft = Math.max(0, Math.min(97, ((subTIni - dStart.getTime()) / rangeTotal) * 100));
                          const sRight = Math.max(sLeft + 2.5, Math.min(100, ((subTFim - dStart.getTime()) / rangeTotal) * 100));
                          const sWidth = Math.max(2.5, sRight - sLeft);

                          const isEtConcluida = Boolean(etapa.concluida || (etapa.dataEntrega && String(etapa.dataEntrega).trim() !== ''));
                          const temReplanejada = Boolean(etapa.dataReplanejada && String(etapa.dataReplanejada).trim() !== '');
                          const isEtReplanejada = !isEtConcluida && temReplanejada;
                          const dProgEt = parseISO(etapa.dataProgramada, false);
                          const isEtAtrasada = !isEtConcluida && (isEtReplanejada || Boolean(dProgEt && dProgEt.getTime() < hojeMs));
                          const corBarraSub = isEtConcluida ? 'bg-emerald-600' : (isEtAtrasada ? 'bg-rose-500' : 'bg-slate-400');
                          const dtSubIni = this.ctrl.formatarDataBR(etapa.dataInicio || etapa.dataProgramada || '');
                          const dtSubFim = this.ctrl.formatarDataBR(etapa.dataEntrega || etapa.dataReplanejada || etapa.dataProgramada || '');
                          const dtReplanLabel = temReplanejada ? this.ctrl.formatarDataBR(etapa.dataReplanejada) : '';
                          const mostrarLabelSub = sWidth >= 10;

                          return `
                            <div class="flex items-center text-xs ${isEtAtrasada ? 'bg-rose-50/35' : 'bg-slate-50/60'} hover:bg-slate-100/70 transition">
                              <div class="w-64 sm:w-80 py-1.5 pl-8 pr-2.5 border-r border-slate-200/80 shrink-0 flex items-center gap-1.5 min-w-0">
                                <span class="w-1.5 h-1.5 rounded-full ${isEtConcluida ? 'bg-emerald-500' : (isEtAtrasada ? 'bg-rose-500' : 'bg-slate-400')} shrink-0"></span>
                                <span class="px-1.5 py-0.2 rounded text-[9px] font-semibold border ${this.ctrl.obterEstiloEtapa(etapa.nome)} shrink-0 whitespace-nowrap">
                                  ${this.ctrl.escapeHtml(etapa.nome)}
                                </span>
                                <span class="text-[11px] text-slate-700 truncate flex-1" title="${this.ctrl.escapeHtml(etapa.titulo || etapa.nome)}${etapa.responsavel ? ' (' + this.ctrl.escapeHtml(etapa.responsavel) + ')' : ''}${dtReplanLabel ? ' • Replanejada: ' + dtReplanLabel : ''}">
                                  ${this.ctrl.escapeHtml(etapa.titulo || etapa.nome)}
                                </span>
                                ${isEtReplanejada ? `<span class="text-[8px] font-bold bg-rose-100 text-rose-700 border border-rose-200 px-1 py-0.2 rounded shrink-0" title="Dt Replanejada: ${this.ctrl.escapeHtml(dtReplanLabel)} (em atraso)">Replan.</span>` : ''}
                              </div>
                              <div class="w-24 px-1.5 py-1.5 text-center font-mono text-[9px] ${isEtAtrasada ? 'text-rose-600 font-semibold' : 'text-slate-500'} border-r border-slate-200/80 shrink-0 leading-tight" title="${dtReplanLabel ? 'Dt Replanejada: ' + this.ctrl.escapeHtml(dtReplanLabel) : ''}">
                                <div>${dtSubIni}</div>
                                <div class="${isEtAtrasada ? 'text-rose-500' : 'text-slate-400'}">${dtSubFim}</div>
                              </div>
                              <div class="w-16 py-1.5 text-center font-mono text-[10px] border-r border-slate-200/80 shrink-0">
                                ${isEtConcluida
                                  ? '<span class="text-emerald-600 font-bold" title="Concluída"><i class="fa-solid fa-circle-check text-[11px]"></i></span>'
                                  : (isEtAtrasada
                                    ? `<span class="text-rose-600 font-bold" title="${isEtReplanejada ? 'Atrasada (Replanejada: ' + this.ctrl.escapeHtml(dtReplanLabel) + ')' : 'Atrasada'}"><i class="fa-solid fa-clock text-[11px]"></i></span>`
                                    : '<span class="text-slate-400" title="Pendente"><i class="fa-regular fa-circle text-[10px]"></i></span>')}
                              </div>
                              <div class="flex-1 relative h-8 flex items-center">
                                ${mesesCabecalho.map(m => `
                                  <div style="left: ${m.leftPct}%;" class="absolute top-0 bottom-0 border-r border-slate-100 pointer-events-none"></div>
                                `).join('')}
                                ${mostrarLinhaHoje ? `
                                  <div style="left: ${hojeLeftPct}%;" class="absolute top-0 bottom-0 border-l border-dashed border-rose-400/80 z-20 pointer-events-none"></div>
                                ` : ''}
                                <div 
                                  style="left: ${sLeft.toFixed(2)}%; width: ${sWidth.toFixed(2)}%;" 
                                  class="absolute z-10 h-4 rounded ${corBarraSub} text-white shadow-2xs flex items-center px-1.5 text-[9px] overflow-hidden select-none"
                                  title="${this.ctrl.escapeHtml(etapa.nome)}${etapa.titulo ? ' — ' + this.ctrl.escapeHtml(etapa.titulo) : ''}: ${dtSubIni} até ${dtSubFim}${dtReplanLabel ? ' | Dt Replanejada: ' + dtReplanLabel : ''}${etapa.responsavel ? ' • ' + this.ctrl.escapeHtml(etapa.responsavel) : ''}"
                                >
                                  ${mostrarLabelSub ? `<span class="truncate font-medium">${this.ctrl.escapeHtml(etapa.titulo || etapa.nome)}</span>` : ''}
                                </div>
                              </div>
                            </div>
                          `;
                        }).join('') : ''}
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            `}
          </div>
        `;
      } catch (e) {
        console.error('Erro na renderização do Gantt Detalhado:', e);
        return `<div class="p-6 text-center text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl">Ocorreu um erro ao carregar o gráfico detalhado.</div>`;
      }
    },

  gerarHtmlGantt(itens) {
    try {
      if (!itens || itens.length === 0) {
        return `
          <div class="py-16 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl p-6">
            <i class="fa-regular fa-calendar-xmark text-2xl text-slate-300 mb-2"></i>
            <p class="text-xs">Nenhuma atividade localizada com os filtros selecionados para o cronograma de Gantt.</p>
          </div>
        `;
      }

      const parseISO = (val, padraoFim = false) => {
        if (!val) return null;
        const s = String(val).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
          const [a, m, d] = s.slice(0, 10).split('-').map(Number);
          const dt = new Date(a, m - 1, d);
          return isNaN(dt.getTime()) ? null : dt;
        }
        if (/^\d{4}-\d{1,2}$/.test(s)) {
          const [a, m] = s.split('-').map(Number);
          const d = padraoFim ? new Date(a, m, 0).getDate() : 1;
          const dt = new Date(a, m - 1, d);
          return isNaN(dt.getTime()) ? null : dt;
        }
        if (this.ctrl && typeof this.ctrl.parseData === 'function') {
          const parsed = this.ctrl.parseData(s);
          return (parsed && !isNaN(parsed.getTime())) ? parsed : null;
        }
        const dObj = new Date(s);
        return isNaN(dObj.getTime()) ? null : dObj;
      };

      const hoje = new Date();
      let minTime = Infinity;
      let maxTime = -Infinity;

      const todasProcessadas = [];
      itens.forEach(item => {
        const dIni = parseISO(item.prazoInicio, false) || parseISO(item.etapaDataInicio, false) || parseISO(item.prazo, false) || hoje;
        const dFim = parseISO(item.prazo, true) || parseISO(item.conclusao, true) || dIni || hoje;
        const tIni = dIni.getTime();
        const tFim = dFim.getTime() >= tIni ? dFim.getTime() : tIni + 86400000;
        todasProcessadas.push({
          item,
          dIni,
          dFim,
          tIni,
          tFim,
          checado: this.atividadesGanttSelecionadas.has(String(item.id))
        });
      });

      const itensAtivos = todasProcessadas.filter(x => x.checado);
      const baseParaEscala = itensAtivos.length > 0 ? itensAtivos : todasProcessadas;
      baseParaEscala.forEach(obj => {
        if (obj.tIni < minTime) minTime = obj.tIni;
        if (obj.tFim > maxTime) maxTime = obj.tFim;
      });

      if (minTime === Infinity || maxTime === -Infinity) {
        minTime = hoje.getTime();
        maxTime = minTime + 30 * 86400 * 1000;
      }
      if (maxTime - minTime < 1000 * 60 * 60 * 24 * 30) {
        maxTime = minTime + 1000 * 60 * 60 * 24 * 30;
      }

      const dStart = new Date(minTime);
      dStart.setDate(1);
      const dEnd = new Date(maxTime);
      dEnd.setMonth(dEnd.getMonth() + 1);
      dEnd.setDate(0);
      const rangeTotal = Math.max(86400000, dEnd.getTime() - dStart.getTime());
      const mesesCabecalho = [];
      const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      let cursor = new Date(dStart.getFullYear(), dStart.getMonth(), 1);
      let iteracoesSeguranca = 0;

      while (cursor <= dEnd && iteracoesSeguranca < 48) {
        iteracoesSeguranca++;
        const mesIdx = cursor.getMonth();
        const anoNum = cursor.getFullYear();
        const inicioMes = new Date(anoNum, mesIdx, 1).getTime();
        const fimMes = new Date(anoNum, mesIdx + 1, 0, 23, 59, 59).getTime();
        const leftPct = Math.max(0, ((inicioMes - dStart.getTime()) / rangeTotal) * 100);
        const widthPct = Math.min(100 - leftPct, ((fimMes - inicioMes) / rangeTotal) * 100);
        mesesCabecalho.push({
          rotulo: `${nomesMeses[mesIdx]}/${String(anoNum).slice(2)}`,
          leftPct: leftPct.toFixed(2),
          widthPct: widthPct.toFixed(2)
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }

      const hojeMs = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
      const mostrarLinhaHoje = hojeMs >= dStart.getTime() && hojeMs <= dEnd.getTime();
      const hojeLeftPct = mostrarLinhaHoje
        ? Math.max(0, Math.min(100, ((hojeMs - dStart.getTime()) / rangeTotal) * 100)).toFixed(2)
        : null;
      const larguraTimelineMin = Math.max(360, mesesCabecalho.length * 56);

      return `
        <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
          <div class="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2.5">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs shadow-xs shrink-0">
                <i class="fa-solid fa-timeline"></i>
              </div>
              <div>
                <h4 class="font-bold text-sm text-slate-900 leading-tight">Cronograma Executivo (Gráfico de Gantt)</h4>
                <p class="text-[11px] text-slate-500">
                  Exibindo <strong>${itensAtivos.length} de ${todasProcessadas.length}</strong> iniciativa(s) selecionada(s)
                </p>
              </div>
            </div>
            <div class="flex items-center flex-wrap gap-2">
              <div class="gantt-selection-controls flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2 py-1 rounded-xl text-[11px]">
                <span class="text-slate-500 font-semibold mr-0.5">Exibir:</span>
                <button 
                  type="button" 
                  onclick="app.visaoExecutivaComponent.selecionarTodasAtividadesGantt(true)" 
                  class="px-2 py-0.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-md text-indigo-700 font-semibold transition active:scale-95 shadow-2xs cursor-pointer"
                >
                  Todas
                </button>
                <button 
                  type="button" 
                  onclick="app.visaoExecutivaComponent.selecionarTodasAtividadesGantt(false)" 
                  class="px-2 py-0.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-md text-slate-600 font-medium transition active:scale-95 shadow-2xs cursor-pointer"
                >
                  Limpar
                </button>
              </div>
              <div class="flex items-center flex-wrap gap-2.5 text-[10px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-xl">
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-emerald-600"></span> Concluído</span>
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-blue-600"></span> Em Andamento</span>
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-amber-500"></span> Bloqueado</span>
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-xs bg-rose-600"></span> P0 Crítica</span>
                ${mostrarLinhaHoje ? '<span class="inline-flex items-center gap-1 text-rose-600 font-semibold"><span class="w-0.5 h-2.5 bg-rose-500 inline-block"></span> Hoje</span>' : ''}
              </div>
            </div>
          </div>

          <div class="border border-slate-200 rounded-xl overflow-x-auto bg-white">
            <div style="min-width: ${larguraTimelineMin + 420}px;">
              <div class="flex border-b border-slate-200 bg-slate-100/90 text-[10px] uppercase tracking-wider font-bold text-slate-600 select-none">
                <div class="w-64 sm:w-80 p-2.5 border-r border-slate-200 shrink-0 flex items-center gap-2">
                  <span class="gantt-checkbox-col w-4"></span>
                  <span>Iniciativa / Atividade</span>
                </div>
                <div class="w-24 p-2.5 text-center border-r border-slate-200 shrink-0">Período</div>
                <div class="w-16 p-2.5 text-center border-r border-slate-200 shrink-0">Prog.</div>
                <div class="flex-1 relative h-9">
                  ${mesesCabecalho.map(m => `
                    <div 
                      style="left: ${m.leftPct}%; width: ${m.widthPct}%;" 
                      class="absolute top-0 bottom-0 border-r border-slate-200/80 flex items-center justify-center font-mono text-[10px] font-semibold text-slate-600 truncate px-0.5"
                    >
                      ${m.rotulo}
                    </div>
                  `).join('')}
                  ${mostrarLinhaHoje ? `
                    <div style="left: ${hojeLeftPct}%;" class="absolute top-0 bottom-0 border-l-2 border-rose-500 z-20 pointer-events-none" title="Hoje">
                      <span class="absolute top-0.5 -translate-x-1/2 px-1 py-0.2 rounded bg-rose-600 text-white text-[8px] font-bold uppercase tracking-wider shadow-2xs">Hoje</span>
                    </div>
                  ` : ''}
                </div>
              </div>

              <div class="divide-y divide-slate-100 bg-white">
                ${todasProcessadas.map((obj, idxRow) => {
                  const it = obj.item;
                  const isSelecionado = obj.checado;
                  const leftPct = Math.max(0, Math.min(97, ((obj.tIni - dStart.getTime()) / rangeTotal) * 100));
                  const rightPct = Math.max(leftPct + 3, Math.min(100, ((obj.tFim - dStart.getTime()) / rangeTotal) * 100));
                  const widthPct = Math.max(3, rightPct - leftPct);
                  const progresso = Math.min(100, Math.max(0, parseInt(it.progresso, 10) || 0));
                  const statusNorm = this.ctrl.normalizarStatus(it.status);
                  const isConcluido = statusNorm === 'Concluído';
                  let corBarra = 'bg-blue-600';
                  if (isConcluido) corBarra = 'bg-emerald-600';
                  else if (statusNorm === 'Bloqueado') corBarra = 'bg-amber-500';
                  else if (it.prioridade && it.prioridade.includes('P0')) corBarra = 'bg-rose-600';
                  const dtIniStr = this.ctrl.formatarDataBR(it.prazoInicio || '');
                  const dtFimStr = this.ctrl.formatarDataBR(it.prazo || '');
                  const exibirTituloNaBarra = widthPct >= 14;
                  const zebraClass = idxRow % 2 === 1 ? 'bg-slate-50/40' : 'bg-white';

                  return `
                    <div class="gantt-row flex items-center text-xs ${zebraClass} hover:bg-indigo-50/30 transition ${!isSelecionado ? 'opacity-45' : ''}" data-id="${this.ctrl.escapeAttrJs(it.id)}">
                      <!-- Checkbox + Identificação -->
                      <div class="w-64 sm:w-80 px-2.5 py-2 border-r border-slate-200/80 shrink-0 flex items-center gap-2 min-w-0">
                        <input 
                          type="checkbox" 
                          ${isSelecionado ? 'checked' : ''} 
                          onchange="app.visaoExecutivaComponent.alternarAtividadeGantt('${this.ctrl.escapeAttrJs(it.id)}', this.checked)"
                          class="gantt-checkbox rounded text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
                          title="Marcar/desmarcar para exibição no Gantt"
                        >
                        <span class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 shrink-0">
                          #${this.ctrl.escapeHtml(it.id)}
                        </span>
                        <div class="min-w-0 flex-1">
                          <span class="font-semibold text-slate-800 truncate block text-[11px]" title="${this.ctrl.escapeHtml(it.titulo)}">
                            ${this.ctrl.escapeHtml(it.titulo)}
                          </span>
                          <span class="text-[10px] text-slate-400 truncate block">${this.ctrl.escapeHtml(it.cadeiaValor || '')}${it.responsavel ? ' • ' + this.ctrl.escapeHtml(it.responsavel) : ''}</span>
                        </div>
                      </div>
                      <!-- Período -->
                      <div class="w-24 px-1.5 py-2 text-center font-mono text-[10px] text-slate-600 border-r border-slate-200/80 shrink-0 leading-tight">
                        <div>${dtIniStr}</div>
                        <div class="text-slate-400">${dtFimStr}</div>
                      </div>
                      <!-- Progresso -->
                      <div class="w-16 p-2 text-center font-mono text-[11px] font-bold border-r border-slate-200/80 shrink-0 ${isConcluido ? 'text-emerald-700' : 'text-slate-700'}">
                        ${progresso}%
                      </div>
                      <!-- Linha Temporal / Barra de Gantt -->
                      <div class="flex-1 relative h-11 flex items-center">
                        ${mesesCabecalho.map(m => `
                          <div style="left: ${m.leftPct}%;" class="absolute top-0 bottom-0 border-r border-slate-100 pointer-events-none"></div>
                        `).join('')}
                        ${mostrarLinhaHoje ? `
                          <div style="left: ${hojeLeftPct}%;" class="absolute top-0 bottom-0 border-l border-dashed border-rose-400/80 z-20 pointer-events-none"></div>
                        ` : ''}
                        ${isSelecionado ? `
                          <div 
                            style="left: ${leftPct.toFixed(2)}%; width: ${widthPct.toFixed(2)}%;" 
                            class="absolute z-10 h-6 rounded-md ${corBarra} text-white shadow-xs flex items-center ${exibirTituloNaBarra ? 'justify-between px-2' : 'justify-center px-1'} overflow-hidden select-none"
                            title="${this.ctrl.escapeHtml(it.titulo)} (${statusNorm}) — ${dtIniStr} até ${dtFimStr} (${progresso}%)"
                          >
                            <div class="absolute inset-y-0 left-0 bg-white/20 pointer-events-none" style="width: ${progresso}%"></div>
                            ${exibirTituloNaBarra ? `
                              <span class="text-[10px] font-medium truncate relative z-10 pr-1.5">
                                ${this.ctrl.escapeHtml(it.titulo)}
                              </span>
                            ` : ''}
                            <span class="text-[9px] font-mono font-bold relative z-10 shrink-0">
                              ${progresso}%
                            </span>
                          </div>
                        ` : `
                          <span class="text-[10px] text-slate-400 italic px-3 select-none">Ocultada da apresentação</span>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    } catch (e) {
      console.error('Erro na renderização do Gantt:', e);
      return `<div class="p-6 text-center text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl">Ocorreu um erro ao carregar o gráfico de Gantt. Verifique as datas das atividades.</div>`;
    }
  }
};

window.VisaoExecutivaGanttRenderer = VisaoExecutivaGanttRenderer;