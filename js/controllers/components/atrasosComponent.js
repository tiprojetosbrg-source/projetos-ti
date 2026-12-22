// js/controllers/components/atrasosComponent.js
class AtrasosComponent {
  constructor(controller) {
    this.ctrl = controller;
  }

  // ================= AUXILIARES DE NORMALIZAÇÃO E FILTRO =================
  _normalizarTextoComparacao(valor) {
    return String(valor || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[\s\-_]+/g, '');
  }

  _isAtividadeIgnorada(item) {
    const statusBruto = this._normalizarTextoComparacao(item.status);
    const statusNorm = this._normalizarTextoComparacao(this.ctrl.normalizarStatus(item.status));
    const termosIgnorados = ['bloque', 'conclu', 'finaliz', 'backlog', 'cancel'];
    return termosIgnorados.some(termo => statusBruto.includes(termo) || statusNorm.includes(termo));
  }

  _isEtapaIgnorada(et) {
    const statusEt = this._normalizarTextoComparacao(et.status);
    const nomeEt = this._normalizarTextoComparacao(et.nome);
    const tituloEt = this._normalizarTextoComparacao(et.titulo);
    const termosIgnorados = ['impediment', 'backlog', 'cancel'];
    return termosIgnorados.some(termo => statusEt.includes(termo) || nomeEt.includes(termo) || tituloEt.includes(termo));
  }

  // ================= REGRAS DE ATRASO (ETAPA >> ATIVIDADE) =================
  obterDadosAtividadesForaDoPrazo() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const resultado = [];

    this.ctrl.bancoDados.forEach(item => {
      // REGRA: Atividade Concluída, Bloqueada, Cancelada ou em Backlog -> Não exibe nenhuma etapa
      if (this._isAtividadeIgnorada(item)) {
        return;
      }

      const statusAtivNorm = this._normalizarTextoComparacao(this.ctrl.normalizarStatus(item.status));
      const isPendencia = item.tipo === 'Pendência';
      const etapas = isPendencia
        ? [{
            nome: 'Pendência',
            titulo: item.titulo || '',
            responsavel: item.responsavel,
            dataProgramada: item.prazo || '',
            dataReplanejada: '',
            dataEntrega: item.conclusao || '',
            concluida: Boolean(item.conclusao || statusAtivNorm.includes('conclu')),
            obs: item.observacoes || '',
            status: item.status
          }]
        : ((item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0)
          ? item.etapasCiclo
          : [{
              nome: item.etapa || 'Dev',
              titulo: item.titulo || '',
              responsavel: item.responsavel,
              dataProgramada: item.etapaInicio,
              dataReplanejada: item.etapaReplanejada || '',
              dataEntrega: item.etapaFim,
              concluida: Boolean(item.etapaFim || statusAtivNorm.includes('conclu')),
              obs: item.etapaObs || '',
              status: item.status
            }]);

      etapas.forEach((et, idxEtapa) => {
        const statusEtapaNorm = this._normalizarTextoComparacao(et.status);

        // REGRA: Etapa Concluída -> Não exibe
        const isConcluida = Boolean(
          et.concluida ||
          (et.dataEntrega && String(et.dataEntrega).trim() !== '') ||
          statusEtapaNorm.includes('conclu') ||
          statusEtapaNorm.includes('finaliz')
        );
        if (isConcluida) return;

        // REGRA: Etapa em Impedimento, Backlog ou Cancelada -> Não exibe
        if (this._isEtapaIgnorada(et)) {
          return;
        }

        const responsavelEtapa = et.responsavel || item.responsavel || 'Não informado';
        const dtProgStr = String(et.dataProgramada || et.Data_Programada || (!item.etapasCiclo ? item.etapaInicio : '') || '').trim();
        const dtReplanStr = String(et.dataReplanejada || et.Data_Replanejada || (!item.etapasCiclo ? item.etapaReplanejada : '') || '').trim();
        const temReplanejada = Boolean(dtReplanStr);

        const dataProgRaw = dtProgStr ? this.ctrl.parseData(dtProgStr) : null;
        const dataProgValida = Boolean(dataProgRaw && !isNaN(dataProgRaw.getTime()));
        const dProgLimpo = dataProgValida
          ? new Date(dataProgRaw.getFullYear(), dataProgRaw.getMonth(), dataProgRaw.getDate())
          : null;

        const dataReplanRaw = dtReplanStr ? this.ctrl.parseData(dtReplanStr) : null;
        const dataReplanValida = Boolean(dataReplanRaw && !isNaN(dataReplanRaw.getTime()));
        const dReplanLimpo = dataReplanValida
          ? new Date(dataReplanRaw.getFullYear(), dataReplanRaw.getMonth(), dataReplanRaw.getDate())
          : null;

        const dataReplanejadaFormatada = temReplanejada
          ? (dataReplanValida ? this.ctrl.formatarDataBR(dtReplanStr) : dtReplanStr)
          : '';

        const montarRegistroAtraso = ({ semData, diasAtraso, dataProgramadaFormatada }) => ({
          etapaIndex: idxEtapa + 1,
          etapaNome: et.nome,
          etapaTitulo: et.titulo || '',
          semData,
          replanejada: temReplanejada,
          diasAtraso,
          dataProgramada: dtProgStr,
          dataProgramadaFormatada,
          dataReplanejada: dtReplanStr,
          dataReplanejadaFormatada,
          obsEtapa: et.obs || item.etapaObs || '',
          atividadeId: item.id,
          atividadeTitulo: item.titulo,
          cadeiaValor: item.cadeiaValor,
          equipe: item.equipe,
          prioridade: item.prioridade,
          statusAtividade: item.status,
          responsavel: responsavelEtapa,
          desenvolvedor: item.desenvolvedor || 'Não informado',
          progresso: item.progresso
        });

        // REGRA DE REPLANEJAMENTO: se Dt Replanejada estiver preenchida, consta SEMPRE como atraso
        if (temReplanejada) {
          let dias = 0;
          if (dProgLimpo && dProgLimpo < hoje) {
            dias = Math.max(1, Math.floor((hoje.getTime() - dProgLimpo.getTime()) / (1000 * 60 * 60 * 24)));
          } else if (dReplanLimpo && dReplanLimpo < hoje) {
            dias = Math.max(1, Math.floor((hoje.getTime() - dReplanLimpo.getTime()) / (1000 * 60 * 60 * 24)));
          }
          resultado.push(montarRegistroAtraso({
            semData: !dataProgValida,
            diasAtraso: dias,
            dataProgramadaFormatada: dataProgValida
              ? this.ctrl.formatarDataBR(dtProgStr)
              : (dtProgStr || 'Não informada')
          }));
          return;
        }

        // REGRA 1: Etapa sem data programada (ou data inválida) -> Exibe no relatório
        if (!dtProgStr || !dataProgValida) {
          resultado.push(montarRegistroAtraso({
            semData: true,
            diasAtraso: 0,
            dataProgramadaFormatada: dtProgStr || 'Não informada'
          }));
          return;
        }

        // REGRA 2: Data programada vencida (D+1 do vencimento)
        if (dProgLimpo < hoje) {
          const diffTempo = hoje.getTime() - dProgLimpo.getTime();
          const dias = Math.max(1, Math.floor(diffTempo / (1000 * 60 * 60 * 24)));
          resultado.push(montarRegistroAtraso({
            semData: false,
            diasAtraso: dias,
            dataProgramadaFormatada: this.ctrl.formatarDataBR(dtProgStr)
          }));
        }
      });
    });

    return resultado.sort((a, b) => {
      const aVencido = a.diasAtraso > 0;
      const bVencido = b.diasAtraso > 0;
      if (aVencido !== bVencido) return aVencido ? -1 : 1;
      if (aVencido && bVencido) {
        if (b.diasAtraso !== a.diasAtraso) return b.diasAtraso - a.diasAtraso;
        if (a.replanejada !== b.replanejada) return a.replanejada ? -1 : 1;
      }
      if (a.replanejada !== b.replanejada) return a.replanejada ? -1 : 1;
      if (a.semData !== b.semData) return a.semData ? 1 : -1;
      return 0;
    });
  }

  verificarAtividadeForaDoPrazo(item) {
    if (!item) return false;

    if (this._isAtividadeIgnorada(item)) {
      return false;
    }

    const statusAtivNorm = this._normalizarTextoComparacao(this.ctrl.normalizarStatus(item.status));
    const isPendencia = item.tipo === 'Pendência';
    const etapas = isPendencia
      ? [{
          nome: 'Pendência',
          titulo: item.titulo || '',
          dataProgramada: item.prazo || '',
          dataReplanejada: '',
          dataEntrega: item.conclusao || '',
          concluida: Boolean(item.conclusao || statusAtivNorm.includes('conclu')),
          obs: item.observacoes || '',
          status: item.status
        }]
      : ((item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0)
        ? item.etapasCiclo
        : [{
            nome: item.etapa || 'Dev',
            titulo: item.titulo || '',
            dataProgramada: item.etapaInicio,
            dataReplanejada: item.etapaReplanejada || '',
            dataEntrega: item.etapaFim,
            concluida: Boolean(item.etapaFim || statusAtivNorm.includes('conclu')),
            obs: item.etapaObs || '',
            status: item.status
          }]);

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    for (const et of etapas) {
      const statusEtapaNorm = this._normalizarTextoComparacao(et.status);
      const isConcluida = Boolean(
        et.concluida ||
        (et.dataEntrega && String(et.dataEntrega).trim() !== '') ||
        statusEtapaNorm.includes('conclu') ||
        statusEtapaNorm.includes('finaliz')
      );
      if (isConcluida) continue;

      if (this._isEtapaIgnorada(et)) {
        continue;
      }

      const dtReplanStr = String(et.dataReplanejada || et.Data_Replanejada || (!item.etapasCiclo ? item.etapaReplanejada : '') || '').trim();
      if (dtReplanStr) return true;

      const dtProgStr = String(et.dataProgramada || et.Data_Programada || (!item.etapasCiclo ? item.etapaInicio : '') || '').trim();
      if (!dtProgStr) return true;

      const dataProg = this.ctrl.parseData(dtProgStr);
      if (!dataProg || isNaN(dataProg.getTime())) return true;

      const dProgLimpo = new Date(dataProg.getFullYear(), dataProg.getMonth(), dataProg.getDate());
      if (dProgLimpo < hoje) return true;
    }

    return false;
  }

  // ================= MODAL & EXPORTAÇÃO =================
  abrirModalRelatorioAtrasos() {
    this.ctrl.calcularKpis();
    const itens = this.obterDadosAtividadesForaDoPrazo();
    const container = document.getElementById('corpoRelatorioAtrasos');
    const badgeQtd = document.getElementById('badgeQtdAtrasosModal');
    const lblMedia = document.getElementById('lblResumoMediaAtraso');

    if (badgeQtd) {
      badgeQtd.innerText = `${itens.length} ${itens.length === 1 ? 'etapa' : 'etapas'} com apontamento`;
    }

    if (lblMedia) {
      const itensComAtraso = itens.filter(x => x.diasAtraso > 0);
      const qtdReplanejadas = itens.filter(x => x.replanejada).length;
      const qtdSemData = itens.filter(x => x.semData).length;
      const detalhesExtras = [];
      if (qtdReplanejadas > 0) detalhesExtras.push(`${qtdReplanejadas} replanejada${qtdReplanejadas === 1 ? '' : 's'}`);
      if (qtdSemData > 0) detalhesExtras.push(`${qtdSemData} sem data programada`);
      const infoExtras = detalhesExtras.length > 0
        ? ` <span class="text-slate-400 font-normal">(${detalhesExtras.join(' • ')})</span>`
        : '';

      if (itensComAtraso.length > 0) {
        const media = Math.round(itensComAtraso.reduce((acc, curr) => acc + curr.diasAtraso, 0) / itensComAtraso.length);
        lblMedia.innerHTML = `Média de atraso: <strong class="text-red-700">${media} dias</strong>${infoExtras}`;
      } else if (qtdReplanejadas > 0) {
        lblMedia.innerHTML = `Status: <strong class="text-rose-700">${qtdReplanejadas} etapa(s) replanejada(s) em atraso</strong>${qtdSemData > 0 ? ` <span class="text-slate-400 font-normal">(${qtdSemData} sem data programada)</span>` : ''}`;
      } else if (qtdSemData > 0) {
        lblMedia.innerHTML = `Status: <strong class="text-amber-700">${qtdSemData} etapa(s) sem data programada</strong>`;
      } else {
        lblMedia.innerHTML = `Média de atraso: <strong class="text-emerald-700">0 dias</strong>`;
      }
    }

    if (container) {
      if (itens.length === 0) {
        container.innerHTML = `
          <div class="py-12 flex flex-col items-center justify-center text-center space-y-2">
            <div class="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shadow-2xs border border-emerald-100">
              <i class="fa-solid fa-circle-check"></i>
            </div>
            <h4 class="text-sm font-semibold text-slate-800">Nenhuma etapa fora do prazo!</h4>
            <p class="text-xs text-slate-500 max-w-sm">Todas as etapas ativas estão com prazos regulares ou sob impedimento documentado.</p>
          </div>
        `;
      } else {
        container.innerHTML = itens.map(item => {
          const estiloEtapa = this.ctrl.obterEstiloEtapa(item.etapaNome);
          const seloReplanejada = item.replanejada
            ? `<span class="bg-rose-100 text-rose-800 border border-rose-300 px-2 py-1 rounded-full font-mono text-[10px] font-bold flex items-center gap-1 shadow-2xs" title="Etapa replanejada consta como atraso">
                 <i class="fa-solid fa-calendar-day text-rose-600 text-[10px]"></i>
                 <span>Replan: ${this.ctrl.escapeHtml(item.dataReplanejadaFormatada)}</span>
               </span>`
            : '';

          let badgeAtraso = '';
          if (item.diasAtraso > 0) {
            badgeAtraso = `<span class="bg-red-50 text-red-800 border border-red-300 px-2.5 py-1 rounded-full font-mono text-[11px] font-bold flex items-center gap-1.5 shadow-2xs">
                 <i class="fa-solid fa-clock-rotate-left text-red-600 text-xs"></i>
                 <span>+${item.diasAtraso} ${item.diasAtraso === 1 ? 'dia' : 'dias'} de atraso</span>
               </span>${seloReplanejada}`;
          } else if (item.replanejada) {
            badgeAtraso = `<span class="bg-rose-50 text-rose-800 border border-rose-300 px-2.5 py-1 rounded-full font-mono text-[11px] font-bold flex items-center gap-1.5 shadow-2xs">
                 <i class="fa-solid fa-clock-rotate-left text-rose-600 text-xs"></i>
                 <span>Replanejada (Em Atraso)</span>
               </span>${seloReplanejada}`;
          } else {
            badgeAtraso = `<span class="bg-amber-50 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full font-mono text-[11px] font-bold flex items-center gap-1.5 shadow-2xs">
                 <i class="fa-solid fa-calendar-xmark text-amber-600 text-xs"></i>
                 <span>Sem Data Programada</span>
               </span>`;
          }

          const textoPrazo = item.semData
            ? `<span class="text-amber-800 font-mono text-[11px] block">Prog.: <strong class="text-amber-900 underline">Não preenchida</strong></span>`
            : `<span class="${item.diasAtraso > 0 ? 'text-red-700' : 'text-slate-700'} font-mono text-[11px] block">Prog.: <strong>${this.ctrl.escapeHtml(item.dataProgramadaFormatada)}</strong></span>`;
          const textoReplan = item.replanejada
            ? `<span class="text-rose-700 font-mono text-[11px] block">Replan.: <strong>${this.ctrl.escapeHtml(item.dataReplanejadaFormatada)}</strong></span>`
            : '';

          return `
            <div class="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-2xs hover:border-red-300 transition">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  <span class="px-2.5 py-1 rounded-lg text-xs font-bold border ${estiloEtapa} shadow-2xs whitespace-nowrap">
                    ${this.ctrl.escapeHtml(item.etapaNome)}
                  </span>
                  <div class="min-w-0">
                    <span class="text-sm font-semibold text-slate-900 truncate block">
                      ${this.ctrl.escapeHtml(item.etapaTitulo || item.etapaNome)}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  ${badgeAtraso}
                </div>
              </div>

              <div class="bg-slate-50 border border-slate-200/90 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider shrink-0">Atividade Vinculada:</span>
                  <button 
                    type="button"
                    onclick="app.fecharModalRelatorioAtrasos(); app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(item.atividadeId)}')"
                    class="font-mono font-bold text-xs px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-700 text-slate-800 transition shrink-0 flex items-center gap-1 shadow-2xs"
                    title="Ver detalhes da atividade"
                  >
                    <span>#${this.ctrl.escapeHtml(item.atividadeId)}</span>
                    <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                  </button>
                  <span class="font-medium text-slate-800 text-xs truncate" title="${this.ctrl.escapeHtml(item.atividadeTitulo)}">
                    ${this.ctrl.escapeHtml(item.atividadeTitulo)}
                  </span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  ${this.ctrl.gerarBadgePrioridade(item.prioridade)}
                  <span class="text-[11px] font-mono font-semibold text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">${item.progresso}%</span>
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div class="bg-white/80 p-2 rounded-lg border border-slate-100">
                  <span class="text-slate-400 block text-[10px]">Frente / Equipe</span>
                  <span class="font-medium text-slate-800 truncate block text-[11px]">${this.ctrl.escapeHtml(item.cadeiaValor)} • ${this.ctrl.escapeHtml(item.equipe)}</span>
                </div>
                <div class="bg-white/80 p-2 rounded-lg border border-slate-100">
                  <span class="text-slate-400 block text-[10px]">Resp. da Etapa</span>
                  <span class="font-medium text-slate-800 truncate block text-[11px]">${this.ctrl.escapeHtml(item.responsavel)}</span>
                </div>
                <div class="bg-white/80 p-2 rounded-lg border border-slate-100">
                  <span class="text-slate-400 block text-[10px]">Desenvolvedor</span>
                  <span class="font-medium text-slate-800 truncate block text-[11px]">${this.ctrl.escapeHtml(item.desenvolvedor)}</span>
                </div>
                <div class="bg-white/80 p-2 rounded-lg border border-slate-100">
                  <span class="text-slate-400 block text-[10px]">Situação do Prazo</span>
                  ${textoPrazo}
                  ${textoReplan}
                </div>
              </div>

              <div class="text-xs bg-slate-50/60 p-2.5 rounded-lg border border-slate-200/70">
                <span class="font-semibold text-slate-500 text-[10px] uppercase block mb-0.5">Observações da Etapa:</span>
                <p class="text-slate-700 italic text-[11px] leading-relaxed whitespace-pre-wrap">${this.ctrl.escapeHtml(item.obsEtapa || 'Nenhuma observação registrada.')}</p>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    document.getElementById('modalRelatorioAtrasos')?.classList.remove('hidden');
  }

  fecharModalRelatorioAtrasos() {
    document.getElementById('modalRelatorioAtrasos')?.classList.add('hidden');
  }

  irParaAtividadesForaDoPrazoAPartirDoModal() {
    this.fecharModalRelatorioAtrasos();
    this.ctrl.irParaAtividadesForaDoPrazo();
  }

  baixarRelatorioAtrasosExcel() {
    const itens = this.obterDadosAtividadesForaDoPrazo();
    if (itens.length === 0) {
      this.ctrl.exibirToast('Não há nenhuma demanda atrasada para exportar.', 'info');
      return;
    }
    this.ctrl.excelService.gerarEBaixarRelatorioAtrasos(itens);
    this.ctrl.exibirToast('Relatório de demandas fora do prazo exportado com sucesso!', 'sucesso');
  }
}

window.AtrasosComponent = AtrasosComponent;