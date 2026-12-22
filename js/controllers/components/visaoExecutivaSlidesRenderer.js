// js/controllers/components/visaoExecutivaSlidesRenderer.js
const VisaoExecutivaSlidesRenderer = {
  calcularSpiItem(item, dataCorte = new Date()) {
    const extrairData = (valor, fimMes = false) => {
      if (!valor) return null;
      const s = String(valor).trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const [a, m, d] = s.slice(0, 10).split('-').map(Number);
        return new Date(a, m - 1, d, 0, 0, 0);
      }
      if (/^\d{4}-\d{1,2}$/.test(s)) {
        const [a, m] = s.split('-').map(Number);
        const d = fimMes ? new Date(a, m, 0).getDate() : 1;
        return new Date(a, m - 1, d, 0, 0, 0);
      }
      const parsed = this.ctrl.parseData(s);
      return (parsed && !isNaN(parsed.getTime()))
        ? new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 0, 0, 0)
        : null;
    };

    const dIni = extrairData(item.prazoInicio, false) || extrairData(item.etapaDataInicio, false) || extrairData(item.prazo, false);
    const dFim = extrairData(item.prazo, true) || extrairData(item.conclusao, true) || dIni;
    const ev = Math.min(100, Math.max(0, parseInt(item.progresso, 10) || 0));

    if (!dIni || !dFim) {
      return { pv: ev, ev, spi: 1.0, dIni: null, dFim: null };
    }

    const dHoje = new Date(dataCorte.getFullYear(), dataCorte.getMonth(), dataCorte.getDate(), 0, 0, 0);
    const msPorDia = 86400000;
    const tIni = dIni.getTime();
    const tFim = dFim.getTime() >= tIni ? dFim.getTime() : tIni;
    const tHoje = dHoje.getTime();
    const diasTotais = Math.max(1, Math.round((tFim - tIni) / msPorDia) + 1);

    let pv = 0;
    if (tHoje < tIni) {
      pv = 0;
    } else if (tHoje >= tFim) {
      pv = 100;
    } else {
      const diasDecorridos = Math.max(1, Math.round((tHoje - tIni) / msPorDia) + 1);
      pv = Math.min(100, Math.max(0, Math.round((diasDecorridos / diasTotais) * 100)));
    }

    let spi = 1.0;
    if (pv === 0) {
      spi = ev > 0 ? 1.2 : 1.0;
    } else {
      spi = parseFloat((ev / pv).toFixed(2));
    }

    return { pv, ev, spi, dIni, dFim };
  },

  calcularMetricas(itens) {
    const total = itens.length;
    const concluidas = itens.filter(x => this.ctrl.normalizarStatus(x.status) === 'Concluído').length;
    const emAndamento = itens.filter(x => this.ctrl.normalizarStatus(x.status) === 'Em Andamento').length;
    const revisao = itens.filter(x => this.ctrl.normalizarStatus(x.status) === 'Em Revisão').length;
    const naoIniciadas = itens.filter(x => this.ctrl.normalizarStatus(x.status) === 'Não iniciado').length;
    const criticasP0P1 = itens.filter(x => {
      const p = String(x.prioridade || '');
      const s = this.ctrl.normalizarStatus(x.status);
      return (p.includes('P0') || p.includes('P1')) && s !== 'Concluído';
    });
    const hoje = new Date();
    const dataHojeBR = this.ctrl.formatarDataBR(window.DataUtils ? window.DataUtils.obterDataHojeISO() : hoje.toISOString().slice(0, 10));
    let somaEV = 0;
    let somaPV = 0;
    itens.forEach(item => {
      const { pv, ev } = this.calcularSpiItem(item, hoje);
      somaPV += pv;
      somaEV += ev;
    });
    const progressoMedioReal = total > 0 ? Math.round(somaEV / total) : 0;
    const progressoPlanejadoMedio = total > 0 ? Math.round(somaPV / total) : 0;
    let spiGeral = 1.0;
    if (progressoPlanejadoMedio > 0) {
      spiGeral = parseFloat((progressoMedioReal / progressoPlanejadoMedio).toFixed(2));
    } else if (progressoMedioReal > 0) {
      spiGeral = 1.1;
    }
    const idsItens = new Set(itens.map(x => String(x.id)));
    const todosAtrasos = typeof this.ctrl?.obterDadosAtividadesForaDoPrazo === 'function'
      ? this.ctrl.obterDadosAtividadesForaDoPrazo()
      : [];
    const atrasosDesteGrupo = todosAtrasos.filter(a => idsItens.has(String(a.atividadeId)));
    let totalEtapasConcluidasAteHoje = 0;
    itens.forEach(item => {
      const isItemConcluido = this.ctrl.normalizarStatus(item.status) === 'Concluído' || parseInt(item.progresso, 10) === 100;
      const etapas = item.etapasCiclo && Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
      if (etapas.length > 0) {
        etapas.forEach(et => {
          const concluida = Boolean(et.concluida || (et.dataEntrega && String(et.dataEntrega).trim() !== ''));
          if (concluida) totalEtapasConcluidasAteHoje++;
        });
      } else if (isItemConcluido) {
        totalEtapasConcluidasAteHoje++;
      }
    });
    

    // --- REALIZAÇÕES ---
    const realizacoes = [];
    const dFiltroInicio = this.filtroDataInicioExec ? new Date(`${this.filtroDataInicioExec}T00:00:00`) : null;
    const dFiltroFim = this.filtroDataFimExec ? new Date(`${this.filtroDataFimExec}T23:59:59`) : null;

    // Helper para converter qualquer formato de data (ISO, YYYY-MM, DD/MM/AAAA)
    const extrairDataConclusao = (valor) => {
      if (!valor) return null;
      const s = String(valor).trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const [a, m, d] = s.slice(0, 10).split('-').map(Number);
        return new Date(a, m - 1, d, 23, 59, 59);
      }
      if (/^\d{4}-\d{1,2}$/.test(s)) {
        const [a, m] = s.split('-').map(Number);
        const d = new Date(a, m, 0).getDate();
        return new Date(a, m - 1, d, 23, 59, 59);
      }
      const d = this.ctrl.parseData(s);
      return (d && !isNaN(d.getTime())) ? d : null;
    };

    // Filtra APENAS atividades que foram concluídas DENTRO do período selecionado
    const concluidasNoPeriodo = itens.filter(x => {
      const isConcluido = this.ctrl.normalizarStatus(x.status) === 'Concluído' || parseInt(x.progresso, 10) === 100;
      if (!isConcluido) return false;

      // Se houver filtro de datas, valida rigorosamente se a conclusão ocorreu no período
      if (dFiltroInicio || dFiltroFim) {
        // Busca a data real em que a atividade terminou (conclusão geral ou última etapa finalizada)
        let dtRaw = x.conclusao || x.etapaFim || '';
        if (!dtRaw && x.etapasCiclo && Array.isArray(x.etapasCiclo)) {
          const etapasComData = x.etapasCiclo.filter(e => e.dataEntrega);
          if (etapasComData.length > 0) {
            dtRaw = etapasComData[etapasComData.length - 1].dataEntrega;
          }
        }
        if (!dtRaw) dtRaw = x.prazo; // fallback

        const dConc = extrairDataConclusao(dtRaw);
        if (dConc) {
          if (dFiltroInicio && dConc < dFiltroInicio) return false;
          if (dFiltroFim && dConc > dFiltroFim) return false;
        }
      }
      return true;
    });

    // Ordena as concluídas mais recentes primeiro
    concluidasNoPeriodo.sort((a, b) => {
      const dtA = a.conclusao || a.etapaFim || a.prazo || '';
      const dtB = b.conclusao || b.etapaFim || b.prazo || '';
      return dtB.localeCompare(dtA);
    });

    if (total > 0 && concluidasNoPeriodo.length > 0) {
      const taxaConclusaoGeral = Math.round((concluidasNoPeriodo.length / total) * 100);
      
      // Bullets de destaques continuam existindo
      let bulletsRealizacoes = [];
      const temFiltroDataAtivo = Boolean(this.filtroDataInicioExec || this.filtroDataFimExec);
      
      if (!temFiltroDataAtivo && this.entregaBulletsCustomizados !== null && Array.isArray(this.entregaBulletsCustomizados)) {
        bulletsRealizacoes = this.entregaBulletsCustomizados;
      } else {
        bulletsRealizacoes = concluidasNoPeriodo.slice(0, 4).map(it => {
          let dtConclusaoRaw = it.conclusao || it.etapaFim || '';
          if (!dtConclusaoRaw && it.etapasCiclo && Array.isArray(it.etapasCiclo)) {
            const ets = it.etapasCiclo.filter(e => e.dataEntrega);
            if (ets.length > 0) dtConclusaoRaw = ets[ets.length - 1].dataEntrega;
          }
          const dtConclusao = dtConclusaoRaw ? this.ctrl.formatarDataBR(dtConclusaoRaw) : 'Data não informada';
          return {
            id: it.id,
            titulo: it.titulo,
            dataConclusao: dtConclusao
          };
        });
      }

      const rotuloPeriodo = (this.filtroDataInicioExec && this.filtroDataFimExec)
        ? `${this.ctrl.formatarDataBR(this.filtroDataInicioExec)} a ${this.ctrl.formatarDataBR(this.filtroDataFimExec)}`
        : `Até ${dataHojeBR}`;

      realizacoes.push({
        subtitulo: 'Entregas no período', 
        prazoFormatado: rotuloPeriodo,
        itensDestaque: bulletsRealizacoes,
        badgeTexto: `${concluidasNoPeriodo.length} Concluída(s) (${taxaConclusaoGeral}%)`
      });
    }

    // --- PRÓXIMOS PASSOS ---
    const pendentes = itens.filter(x => {
      const isConcluido = this.ctrl.normalizarStatus(x.status) === 'Concluído' || parseInt(x.progresso, 10) === 100;
      return !isConcluido;
    });

    let totalEtapasFuturas = 0;
    let prazosFuturos = [];
    pendentes.forEach(item => {
      const etapas = item.etapasCiclo && Array.isArray(item.etapasCiclo) ? item.etapasCiclo : [];
      const pendentesEt = etapas.filter(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== ''));
      if (pendentesEt.length > 0) {
        totalEtapasFuturas += pendentesEt.length;
        pendentesEt.forEach(e => {
          const dtFutura = e.dataReplanejada || e.dataProgramada;
          if (dtFutura) prazosFuturos.push(dtFutura);
        });
      } else {
        totalEtapasFuturas += 1;
        if (item.prazo) prazosFuturos.push(item.prazo);
      }
    });

    let proximaDataLimiteFormatada = 'A definir';
    if (prazosFuturos.length > 0) {
      prazosFuturos.sort();
      proximaDataLimiteFormatada = this.ctrl.formatarDataBR(prazosFuturos[0]);
    }

    const proximosPassos = [];
    if (pendentes.length > 0) {
      const textoPadraoProximos = `A partir da presente data (${dataHojeBR}), o portfólio contempla ${pendentes.length} iniciativa(s) ativas com ${totalEtapasFuturas} marco(s) e etapa(s) de homologação, desenvolvimento e deploy planejados, tendo a próxima entrega prevista para ${proximaDataLimiteFormatada}.`;
      const resumoProximosFinal = this.proximosPassosCustomizados !== null
        ? this.proximosPassosCustomizados
        : textoPadraoProximos;

      let bulletsProximos = [];
      if (this.proximosBulletsCustomizados !== null && Array.isArray(this.proximosBulletsCustomizados)) {
        bulletsProximos = this.proximosBulletsCustomizados;
      } else {
        // DATA DE CORTE PARA AVALIAÇÃO DE ATRASO:
        // Usa a data final do filtro se estiver preenchida; senão usa hoje (zerando as horas)
        let dataLimiteComparacao = new Date();
        dataLimiteComparacao.setHours(0, 0, 0, 0);

        if (this.filtroDataFimExec) {
          const [aFim, mFim, dFim] = this.filtroDataFimExec.split('-').map(Number);
          dataLimiteComparacao = new Date(aFim, mFim - 1, dFim, 0, 0, 0);
        }

        const parseDataPrazo = (valor) => {
          if (!valor) return null;
          const s = String(valor).trim();
          if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
            const [a, m, d] = s.slice(0, 10).split('-').map(Number);
            return new Date(a, m - 1, d, 0, 0, 0);
          }
          if (/^\d{4}-\d{1,2}$/.test(s)) {
            const [a, m] = s.split('-').map(Number);
            const d = new Date(a, m, 0).getDate();
            return new Date(a, m - 1, d, 0, 0, 0);
          }
          const d = this.ctrl.parseData(s);
          return (d && !isNaN(d.getTime())) ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0) : null;
        };

        const itensComAtraso = [];
        const itensRegulares = [];

        pendentes.forEach(it => {
          // Obtém a data programada e replanejada da etapa em aberto ou da atividade geral
          let dtProgRaw = '';
          let dtReplanRaw = '';
          if (it.etapasCiclo && Array.isArray(it.etapasCiclo)) {
            const etapaPendente = it.etapasCiclo.find(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== ''));
            if (etapaPendente) {
              if (etapaPendente.dataProgramada) dtProgRaw = etapaPendente.dataProgramada;
              if (etapaPendente.dataReplanejada) dtReplanRaw = etapaPendente.dataReplanejada;
            }
          }
          if (!dtProgRaw) {
            dtProgRaw = it.prazo || it.etapaInicio || '';
          }
          if (!dtReplanRaw && !it.etapasCiclo && it.etapaReplanejada) {
            dtReplanRaw = it.etapaReplanejada;
          }

          const dPrazo = parseDataPrazo(dtProgRaw);
          const temReplanejada = Boolean(String(dtReplanRaw || '').trim());

          // REGRA DE ATRASO:
          // Atrasada se possuir Dt Replanejada OU se a data programada for menor que a data de corte do período
          const estaRealmenteAtrasada = Boolean(temReplanejada || (dPrazo && dPrazo < dataLimiteComparacao));

          if (estaRealmenteAtrasada) {
            itensComAtraso.push({ item: it, dtPrazo: dPrazo, atrasada: true, replanejada: temReplanejada, dtReplanRaw });
          } else {
            itensRegulares.push({ item: it, dtPrazo: dPrazo, atrasada: false, replanejada: false, dtReplanRaw: '' });
          }
        });

        // Ordena as atrasadas da mais antiga para a mais recente
        itensComAtraso.sort((a, b) => {
          const tA = a.dtPrazo ? a.dtPrazo.getTime() : 0;
          const tB = b.dtPrazo ? b.dtPrazo.getTime() : 0;
          return tA - tB;
        });

        // Ordena as regulares pelas mais próximas de vencer
        itensRegulares.sort((a, b) => {
          const tA = a.dtPrazo ? a.dtPrazo.getTime() : Infinity;
          const tB = b.dtPrazo ? b.dtPrazo.getTime() : Infinity;
          return tA - tB;
        });

        // Seleciona as 4 principais combinando atrasadas + regulares mais próximas
        const selecionadas = [...itensComAtraso, ...itensRegulares].slice(0, 4);

        bulletsProximos = selecionadas.map(obj => {
          const it = obj.item || obj;

          // 1. Busca o responsável: primeiro na etapa ativa pendente, depois no mestre da atividade
          let respEncontrado = '';
          if (it.etapasCiclo && Array.isArray(it.etapasCiclo)) {
            const etapaPendente = it.etapasCiclo.find(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== ''));
            if (etapaPendente && etapaPendente.responsavel && String(etapaPendente.responsavel).trim() !== '') {
              respEncontrado = etapaPendente.responsavel;
            }
          }
          if (!respEncontrado && it.responsavel && String(it.responsavel).trim() !== '' && it.responsavel !== 'Não Atribuído') {
            respEncontrado = it.responsavel;
          }
          if (!respEncontrado && it.desenvolvedor) {
            respEncontrado = it.desenvolvedor;
          }

          // 2. Busca a data programada: da etapa pendente ou do prazo geral
          let dtProgRaw = '';
          if (it.etapasCiclo && Array.isArray(it.etapasCiclo)) {
            const etapaPendente = it.etapasCiclo.find(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== ''));
            if (etapaPendente && etapaPendente.dataProgramada) {
              dtProgRaw = etapaPendente.dataProgramada;
            }
          }
          if (!dtProgRaw) {
            dtProgRaw = it.prazo || it.etapaInicio || '';
          }
          const dtProgramada = dtProgRaw ? this.ctrl.formatarDataBR(dtProgRaw) : 'A definir';
          const dtReplanejada = obj.dtReplanRaw ? this.ctrl.formatarDataBR(obj.dtReplanRaw) : '';

          return {
            id: it.id,
            titulo: it.titulo,
            responsavel: respEncontrado || 'Não informado',
            dataProgramada: dtProgramada,
            dataReplanejada: dtReplanejada,
            atrasado: Boolean(obj.atrasada),
            replanejado: Boolean(obj.replanejada)
          };
        });
      }

      proximosPassos.push({
        subtitulo: `Planejamento a partir de ${dataHojeBR}`,
        prazoFormatado: `Início em ${proximaDataLimiteFormatada}`,
        resumo: resumoProximosFinal,
        itensDestaque: bulletsProximos,
        badgeTexto: `${pendentes.length} Pendentes (${totalEtapasFuturas} Etapas)`
      });
    }

    const riscos = [];
    if (this.incluirRiscosAtraso) {
      atrasosDesteGrupo.forEach(at => {
        if (!riscos.some(r => r.iniciativa === at.atividadeTitulo)) {
          let motivoAtraso = '';
          if (at.replanejada && at.diasAtraso > 0) {
            motivoAtraso = `Etapa "${at.etapaNome}" replanejada para ${at.dataReplanejadaFormatada} (${at.diasAtraso} dias de atraso sobre a data programada). ${at.obsEtapa || ''}`;
          } else if (at.replanejada) {
            motivoAtraso = `Etapa "${at.etapaNome}" replanejada para ${at.dataReplanejadaFormatada} (consta como atraso por replanejamento). ${at.obsEtapa || ''}`;
          } else if (at.semData) {
            motivoAtraso = `Etapa "${at.etapaNome}" sem data programada definida. ${at.obsEtapa || ''}`;
          } else {
            motivoAtraso = `Etapa "${at.etapaNome}" com ${at.diasAtraso} dias de atraso. ${at.obsEtapa || ''}`;
          }

          riscos.push({
            id: `atraso_${at.atividadeId}_${at.etapaIndex}`,
            categoria: 'Risco',
            impacto: at.prioridade?.includes('P0') ? 'Alto' : 'Médio',
            iniciativa: at.atividadeTitulo,
            motivo: motivoAtraso.trim(),
            responsavel: at.responsavel,
            prazo: at.replanejada ? `Replan: ${at.dataReplanejadaFormatada}` : (at.dataProgramadaFormatada || '--'),
            tipo: at.replanejada ? 'REPLANEJAMENTO / ATRASO' : 'ATRASO DE PRAZO'
          });
        }
      });
    }
    this.riscosCustomizados.forEach(rc => riscos.push(rc));
    let statusGeral = { 
      texto: 'No Prazo', 
      cor: 'text-emerald-600', 
      bg: 'bg-emerald-600', 
      classeBox: 'border-emerald-300 bg-emerald-50/20' 
    };
    let cardCronogramaBg = 'bg-emerald-600 text-white';

    const temRiscoAlto = riscos.some(r => String(r.impacto || '').toLowerCase() === 'alto');

    if (spiGeral < 0.85 || temRiscoAlto) {
      statusGeral = { 
        texto: 'Em Risco', 
        cor: 'text-rose-600', 
        bg: 'bg-rose-600', 
        classeBox: 'border-rose-300 bg-rose-50/20' 
      };
      cardCronogramaBg = 'bg-rose-600 text-white';
    } else if (spiGeral < 0.95) {
      statusGeral = { 
        texto: 'Em Atenção', 
        cor: 'text-amber-600', 
        bg: 'bg-amber-500', 
        classeBox: 'border-amber-300 bg-amber-50/20' 
      };
      cardCronogramaBg = 'bg-amber-500 text-white';
    } else if (spiGeral >= 1.08 && progressoMedioReal > progressoPlanejadoMedio) {
      // NOVO: Detecta que o Real está acima do Planejado (Ex: 56% vs 46%)
      statusGeral = { 
        texto: 'Adiantado', 
        cor: 'text-indigo-600', 
        bg: 'bg-indigo-600', 
        classeBox: 'border-indigo-300 bg-indigo-50/20' 
      };
      cardCronogramaBg = 'bg-indigo-600 text-white';
    } else {
      statusGeral = { 
        texto: 'No Prazo', 
        cor: 'text-emerald-600', 
        bg: 'bg-emerald-600', 
        classeBox: 'border-emerald-300 bg-emerald-50/20' 
      };
      cardCronogramaBg = 'bg-emerald-600 text-white';
    }
    return {
      total,
      concluidas,
      emAndamento,
      revisao,
      naoIniciadas,
      progressoMedio: progressoMedioReal,
      progressoPlanejadoMedio,
      spiGeral,
      criticasP0P1,
      atrasos: atrasosDesteGrupo,
      statusGeral,
      cardCronogramaBg,
      realizacoes: realizacoes.slice(0, 1),
      proximosPassos: proximosPassos.slice(0, 1),
      riscos
    };
  },

  renderizarTelaSelecao() {
    const container = document.getElementById('conteudoCorpoVisaoExecutiva');
    const headerSub = document.getElementById('subtituloModalVisaoExecutiva');
    if (!container) return;
    if (headerSub) {
      headerSub.innerText = 'Selecione as Cadeias de Valor, o status do Gantt, o período e as frentes para gerar a Visão Executiva';
    }
    const listaMacros = this.obterListaCadeiasDeValor();
    const listaStatus = this.obterListaStatusConfigurados();
    const frentesExibidas = this.obterFrentesFiltradas();
    const frentesAtivas = this.obterFrentesAtivasNaApresentacao();
    container.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-5 py-2">
        <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h4 class="font-bold text-slate-900 text-sm flex items-center gap-2">
                <span class="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs shadow-2xs">
                  <i class="fa-solid fa-sliders text-[11px]"></i>
                </span>
                <span>Cadeia de Valor, Frentes & Filtros</span>
              </h4>
              <p class="text-[11px] text-slate-500 mt-0.5">O filtro de status reflete no Slide 2 (Gantt) sem alterar os indicadores globais do Slide 1</p>
            </div>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 font-mono">
              ${frentesAtivas.length} frente(s) ativa(s)
            </span>
          </div>

          <div class="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 space-y-4">
            <!-- 1. Filtro de Período -->
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/70">
              <div class="flex items-center gap-2">
                <i class="fa-regular fa-calendar text-slate-500 text-xs"></i>
                <span class="text-xs font-semibold text-slate-700">Período:</span>
                ${(this.filtroDataInicioExec || this.filtroDataFimExec) ? `
                  <button type="button" onclick="app.visaoExecutivaComponent.limparFiltroDatasExec()" class="text-[10px] text-rose-600 hover:underline font-medium cursor-pointer">Limpar datas</button>
                ` : ''}
              </div>
              <div class="flex items-center gap-1.5">
                <input 
                  type="date" 
                  id="filtroDataInicioExec" 
                  value="${this.filtroDataInicioExec}" 
                  onchange="app.visaoExecutivaComponent.aoMudarDataInicio(this.value)"
                  class="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-mono text-slate-700 shadow-2xs focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  title="Data Início"
                >
                <span class="text-slate-400 text-[11px] select-none">até</span>
                <input 
                  type="date" 
                  id="filtroDataFimExec" 
                  value="${this.filtroDataFimExec}" 
                  onchange="app.visaoExecutivaComponent.aoMudarDataFim(this.value)"
                  class="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-mono text-slate-700 shadow-2xs focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  title="Data Fim"
                >
              </div>
            </div>

            <!-- 2. Multiseleção: Cadeia de Valor -->
            <div class="space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <i class="fa-solid fa-diagram-project text-indigo-600 text-[11px]"></i>
                  <span>Cadeia de Valor:</span>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700">
                    ${this.macrosSelecionadas.size}/${listaMacros.length}
                  </span>
                </span>
                <div class="flex items-center gap-1.5">
                  <button 
                    type="button" 
                    onclick="app.visaoExecutivaComponent.selecionarTodasMacros(true)" 
                    class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-semibold text-indigo-700 transition active:scale-95 shadow-2xs cursor-pointer"
                  >
                    Marcar Todas
                  </button>
                  <button 
                    type="button" 
                    onclick="app.visaoExecutivaComponent.selecionarTodasMacros(false)" 
                    class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 transition active:scale-95 shadow-2xs cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                ${listaMacros.map(m => {
                  const checado = this.macrosSelecionadas.has(m);
                  const qtd = this.obterQtdItensPorMacro(m);
                  return `
                    <label class="flex items-center justify-between p-2 rounded-xl border ${checado ? 'border-indigo-300 bg-indigo-50/40 ring-1 ring-indigo-200' : 'border-slate-200 bg-white hover:bg-slate-50'} cursor-pointer select-none transition">
                      <span class="flex items-center gap-2 min-w-0 flex-1">
                        <input 
                          type="checkbox" 
                          value="${this.ctrl.escapeAttrJs(m)}" 
                          ${checado ? 'checked' : ''} 
                          onchange="app.visaoExecutivaComponent.aoAlternarMacro('${this.ctrl.escapeAttrJs(m)}', this.checked)"
                          class="rounded text-indigo-600 focus:ring-0 cursor-pointer h-4 w-4 shrink-0"
                        >
                        <span class="text-xs font-semibold text-slate-800 truncate">${this.ctrl.escapeHtml(m)}</span>
                      </span>
                      <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0 ml-1.5">
                        ${qtd}
                      </span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 3. Multiseleção: Status (Slide 2 Gantt) -->
            <div class="space-y-2 pt-3 border-t border-slate-200/70">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <i class="fa-solid fa-layer-group text-emerald-600 text-[11px]"></i>
                  <span>Status (Slide 2 Gantt):</span>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                    ${this.statusSelecionadosExec.size}/${listaStatus.length}
                  </span>
                </span>
                <div class="flex items-center gap-1.5">
                  <button 
                    type="button" 
                    onclick="app.visaoExecutivaComponent.selecionarTodosStatusExec(true)" 
                    class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-semibold text-emerald-700 transition active:scale-95 shadow-2xs cursor-pointer"
                  >
                    Marcar Todos
                  </button>
                  <button 
                    type="button" 
                    onclick="app.visaoExecutivaComponent.selecionarTodosStatusExec(false)" 
                    class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 transition active:scale-95 shadow-2xs cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                ${listaStatus.map(st => {
                  const checado = this.statusSelecionadosExec.has(st);
                  const qtd = this.obterQtdItensPorStatus(st);
                  const dotCor = this.obterEstiloDotStatusExec(st);
                  return `
                    <label class="flex items-center justify-between p-2 rounded-xl border ${checado ? 'border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200' : 'border-slate-200 bg-white hover:bg-slate-50'} cursor-pointer select-none transition">
                      <span class="flex items-center gap-2 min-w-0 flex-1">
                        <input 
                          type="checkbox" 
                          value="${this.ctrl.escapeAttrJs(st)}" 
                          ${checado ? 'checked' : ''} 
                          onchange="app.visaoExecutivaComponent.aoAlternarStatusExec('${this.ctrl.escapeAttrJs(st)}', this.checked)"
                          class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-4 w-4 shrink-0"
                        >
                        <span class="w-2 h-2 rounded-full ${dotCor} shrink-0"></span>
                        <span class="text-xs font-semibold text-slate-800 truncate">${this.ctrl.escapeHtml(st)}</span>
                      </span>
                      <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0 ml-1.5">
                        ${qtd}
                      </span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-1">
            <span class="text-xs text-slate-500 font-medium">Frentes do portfólio:</span>
            <div class="flex items-center gap-1.5">
              <button 
                type="button" 
                onclick="app.visaoExecutivaComponent.selecionarFrentesVisiveis(true)" 
                class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-semibold text-indigo-700 transition active:scale-95 shadow-2xs cursor-pointer"
              >
                Marcar Todas
              </button>
              <button 
                type="button" 
                onclick="app.visaoExecutivaComponent.selecionarFrentesVisiveis(false)" 
                class="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 transition active:scale-95 shadow-2xs cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>

          ${frentesExibidas.length === 0 ? `
            <div class="py-8 text-center text-slate-400 space-y-1 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
              <i class="fa-solid fa-filter-circle-xmark text-xl text-slate-300"></i>
              <div class="text-xs font-semibold text-slate-700">Nenhuma frente com iniciativas ativas</div>
              <p class="text-[11px] text-slate-500">Tente selecionar outra Cadeia de Valor ou ajustar a busca.</p>
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
              ${frentesExibidas.map(frente => {
                const checado = this.cadeiasSelecionadas.has(frente);
                const itensFrente = this.obterItensCadeia(frente, true);
                const macroPai = this.obterMacroDaFrente(frente);
                return `
                  <label class="flex items-center justify-between p-2.5 rounded-xl border ${checado ? 'border-indigo-300 bg-indigo-50/30 ring-1 ring-indigo-200' : 'border-slate-200 bg-white hover:bg-slate-50'} cursor-pointer select-none transition">
                    <span class="flex items-center gap-2 min-w-0 flex-1">
                      <input 
                        type="checkbox" 
                        value="${this.ctrl.escapeAttrJs(frente)}" 
                        ${checado ? 'checked' : ''} 
                        onchange="app.visaoExecutivaComponent.aoAlternarCadeia('${this.ctrl.escapeAttrJs(frente)}', this.checked)"
                        class="rounded text-indigo-600 focus:ring-0 cursor-pointer h-4 w-4 shrink-0"
                      >
                      <span class="min-w-0">
                        <span class="text-xs font-semibold text-slate-800 truncate block">${this.ctrl.escapeHtml(frente)}</span>
                        ${macroPai ? `<span class="text-[10px] text-slate-400 truncate block">${this.ctrl.escapeHtml(macroPai)}</span>` : ''}
                      </span>
                    </span>
                    <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0 ml-1.5">
                      ${itensFrente.length}
                    </span>
                  </label>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-slate-800 text-xs flex items-center gap-2">
              <i class="fa-solid fa-triangle-exclamation text-amber-500"></i> Riscos e Pontos de Atenção
            </span>
          </div>
          <div class="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
            <input 
              type="checkbox" 
              id="chkIncluirAtrasosExec" 
              ${this.incluirRiscosAtraso ? 'checked' : ''} 
              onchange="app.visaoExecutivaComponent.alternarInclusaoAtrasos(this.checked)"
              class="rounded text-amber-600 focus:ring-0 cursor-pointer h-4 w-4"
            >
            <label for="chkIncluirAtrasosExec" class="text-xs text-slate-700 cursor-pointer font-medium select-none">
              Incluir automaticamente iniciativas com atraso de prazo como Riscos / Pontos de Atenção
            </label>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <span class="text-xs text-slate-500">
            <strong class="text-slate-800 font-mono">${frentesAtivas.length}</strong> frente(s) selecionada(s)
          </span>
          <button 
            type="button" 
            onclick="app.gerarVisaoExecutiva()" 
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-xs shadow-md active:scale-95 transition flex items-center gap-2 cursor-pointer"
          >
            <i class="fa-solid fa-wand-magic-sparkles text-xs"></i>
            <span>Gerar Visão Executiva</span>
          </button>
        </div>
      </div>
    `;
  },

  renderizarModeloStatusReport(container, headerSub) {
    const frentesAtivas = this.obterFrentesAtivasNaApresentacao();
    const itensGlobais = this.obterItensSelecionados(true);
    const m = this.calcularMetricas(itensGlobais);
    const listaStatus = this.obterListaStatusConfigurados();
    const tituloMacro = this.obterRotuloMacrosSelecionadas();
    const rotuloStatus = this.obterRotuloStatusSelecionados();

    if (headerSub) {
      headerSub.innerText = `Status Report Executivo – ${tituloMacro} (${frentesAtivas.length} Frente(s) Ativa(s))`;
    }

    const textoOverviewPadrao = `Portfólio estruturado em ${frentesAtivas.length} frente(s) ativa(s): ${frentesAtivas.slice(0, 4).join(', ')}${frentesAtivas.length > 4 ? '...' : ''}. Evolução média de ${m.progressoMedio}% realizada (Planejado: ${m.progressoPlanejadoMedio}%). ${m.concluidas} iniciativa(s) 100% concluída(s) e ${m.emAndamento} em execução. ${m.riscos.length > 0 ? `Itens sob acompanhamento focados em ${m.riscos.length} risco(s) / ponto(s) de atenção.` : 'Cronograma alinhado e em conformidade com os marcos planejados.'}`;

    const textoOverviewFinal = this.overviewCustomizado !== null
      ? this.overviewCustomizado
      : textoOverviewPadrao;

    container.innerHTML = `
      <div class="space-y-4">
        <!-- Barra de Ações Superior -->
        <div class="barra-acoes-modal flex flex-wrap items-center justify-between gap-3 bg-slate-100 p-2.5 rounded-xl border border-slate-200">
          <div class="flex items-center flex-wrap gap-2">
            <button 
              type="button" 
              onclick="app.visaoExecutivaComponent.voltarParaSelecao()" 
              class="px-2.5 py-1 text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <i class="fa-solid fa-arrow-left text-[10px]"></i>
              <span>Editar Filtros</span>
            </button>
            <div class="relative">
              <button
                type="button"
                id="btnToggleStatusRapidoExec"
                onclick="app.visaoExecutivaComponent.toggleDropdownStatusRapidoExec(event)"
                class="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 shadow-2xs text-xs transition cursor-pointer"
                title="Filtra somente as atividades exibidas no Slide 2 e 3 (Gantt)"
              >
                <i class="fa-solid fa-filter text-emerald-600 text-[10px]"></i>
                <span class="text-[11px] font-semibold text-slate-600">Status (Gantt):</span>
                <strong id="lblStatusRapidoExec" class="text-xs font-semibold text-slate-800">${this.ctrl.escapeHtml(rotuloStatus)}</strong>
                <i class="fa-solid fa-chevron-down text-[9px] text-slate-400 ml-0.5"></i>
              </button>
              <div
                id="dropdownStatusRapidoExec"
                onclick="event.stopPropagation()"
                class="hidden absolute left-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 p-2.5 z-40 space-y-2 animate-modal"
              >
                <div class="flex items-center justify-between pb-1.5 border-b border-slate-100 text-[11px]">
                  <span class="font-semibold text-slate-700">Status (Slide 2 e 3)</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" onclick="app.visaoExecutivaComponent.selecionarTodosStatusExec(true)" class="text-emerald-700 hover:underline font-semibold text-[10px] cursor-pointer">Todos</button>
                    <span class="text-slate-300">•</span>
                    <button type="button" onclick="app.visaoExecutivaComponent.selecionarTodosStatusExec(false)" class="text-slate-500 hover:underline font-medium text-[10px] cursor-pointer">Limpar</button>
                  </div>
                </div>
                <div class="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                  ${listaStatus.map(st => {
                    const checado = this.statusSelecionadosExec.has(st);
                    const dotCor = this.obterEstiloDotStatusExec(st);
                    return `
                      <label class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none text-xs">
                        <input
                          type="checkbox"
                          class="chk-status-rapido-exec rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
                          ${checado ? 'checked' : ''}
                          onchange="app.visaoExecutivaComponent.aoAlternarStatusExec('${this.ctrl.escapeAttrJs(st)}', this.checked)"
                        >
                        <span class="w-2 h-2 rounded-full ${dotCor} shrink-0"></span>
                        <span class="font-medium text-slate-800 truncate">${this.ctrl.escapeHtml(st)}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
            <span class="text-slate-300">|</span>
            <div class="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5 text-xs shadow-2xs">
              <button 
                type="button" 
                id="btnAbaSlideB1" 
                onclick="app.visaoExecutivaComponent.alternarAbaSlideB(1)" 
                class="${this.abaSlideB === 1 ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'} px-3 py-1 rounded-md font-semibold transition cursor-pointer"
              >
                1. Status Report (RAG)
              </button>
              <button 
                type="button" 
                id="btnAbaSlideB2" 
                onclick="app.visaoExecutivaComponent.alternarAbaSlideB(2)" 
                class="${this.abaSlideB === 2 ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'} px-3 py-1 rounded-md font-semibold transition cursor-pointer"
              >
                2. Cronograma Gantt
              </button>
              <button 
                type="button" 
                id="btnAbaSlideB3" 
                onclick="app.visaoExecutivaComponent.alternarAbaSlideB(3)" 
                class="${this.abaSlideB === 3 ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'} px-3 py-1 rounded-md font-semibold transition cursor-pointer"
              >
                3. Gantt com Etapas
              </button>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-xs font-mono font-bold text-slate-700 hidden sm:inline">
              ${tituloMacro}
            </span>
          </div>
        </div>

        <!-- CONTAINER GERAL DOS SLIDES -->
        <div id="containerApresentacaoSlides" class="space-y-4">
          
          <!-- SLIDE 1: STATUS REPORT EXECUTIVO -->
          <div id="slide1StatusReport" class="slide-executivo ${this.abaSlideB === 1 ? '' : 'hidden'}">
            <div id="gridCorpoRelatorioExecutivo" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              
              <!-- Coluna Esquerda: Status Geral, Evolução, Frentes e Cards -->
              <div class="lg:col-span-4 space-y-4">
                <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-card space-y-4">
                  <!-- STATUS GERAL -->
                  <div class="border-b border-slate-100 pb-3">
                    <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Status Geral</span>
                    <div class="text-2xl sm:text-3xl font-extrabold ${m.statusGeral.cor} tracking-tight mt-0.5 flex items-center gap-2">
                      <span>${m.statusGeral.texto}</span>
                      <span class="w-2.5 h-2.5 rounded-full ${m.statusGeral.bg} animate-pulse shrink-0"></span>
                    </div>
                  </div>

                  <!-- EVOLUÇÃO DE PROJETO (BARRA REAL + MARCADOR PLANEJADO) -->
                  <div class="space-y-2">
                    <div class="flex items-center justify-between text-xs font-semibold gap-2">
                      <span class="text-slate-700">Evolução do Portfólio</span>
                      <span class="font-mono text-slate-500 text-[11px] flex items-center gap-1.5 whitespace-nowrap">
                        <span>Plan <strong class="text-indigo-700">${m.progressoPlanejadoMedio}%</strong></span>
                        <span class="text-slate-300">•</span>
                        <span>Real <strong class="text-emerald-700">${m.progressoMedio}%</strong></span>
                      </span>
                    </div>
                    <div class="relative w-full bg-slate-100 rounded-full h-3 border border-slate-200/80 shadow-inner">
                      <div class="bg-blue-600 h-full rounded-full transition-all duration-500" style="width: ${m.progressoMedio}%;"></div>
                      <div
                        class="absolute top-[-3px] bottom-[-3px] w-0.5 bg-indigo-700 rounded-full shadow-xs pointer-events-none"
                        style="left: ${Math.min(99, Math.max(1, m.progressoPlanejadoMedio))}%;"
                        title="Meta planejada até hoje: ${m.progressoPlanejadoMedio}%"
                      ></div>
                    </div>
                    <div class="flex items-center justify-between text-[10px] text-slate-400">
                      <span>${m.concluidas} de ${m.total} concluída(s)</span>
                      <span class="inline-flex items-center gap-1"><span class="w-1.5 h-2.5 bg-indigo-700 rounded-xs inline-block"></span> Marca planejada</span>
                    </div>
                  </div>

                  <!-- IMPLEMENTAÇÕES / FRENTES -->
                  <div class="space-y-2.5 pt-2.5 border-t border-slate-100">
                    <div class="flex items-center justify-between">
                      <span class="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                        Implementações / Frentes
                      </span>
                      <span class="text-[10px] font-mono text-slate-400">${frentesAtivas.length} frente(s)</span>
                    </div>
                    <div class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      ${frentesAtivas.map(frente => {
                        const itensF = this.obterItensCadeia(frente, true);
                        const mf = this.calcularMetricas(itensF);
                        let maiorTimestamp = -Infinity;
                        let maiorPrazoRaw = '';
                        itensF.forEach(it => {
                          const candidatos = [it.prazo, it.conclusao].filter(Boolean);
                          candidatos.forEach(p => {
                            const d = this.ctrl.parseData(p);
                            if (d && !isNaN(d.getTime())) {
                              if (d.getTime() > maiorTimestamp) {
                                maiorTimestamp = d.getTime();
                                maiorPrazoRaw = p;
                              }
                            } else if (maiorTimestamp === -Infinity && p > maiorPrazoRaw) {
                              maiorPrazoRaw = p;
                            }
                          });
                        });
                        const prazoF = maiorPrazoRaw ? this.ctrl.formatarMesAno(maiorPrazoRaw) : 'TBD';
                        let corBarraFrente = 'bg-sky-600';
                        if (mf.spiGeral < 0.80) corBarraFrente = 'bg-rose-500';
                        else if (mf.spiGeral < 0.95) corBarraFrente = 'bg-amber-500';
                        else if (mf.progressoMedio === 100) corBarraFrente = 'bg-emerald-600';

                        return `
                          <div class="space-y-1 text-xs">
                            <div class="flex items-center justify-between gap-2">
                              <span class="font-semibold text-slate-800 truncate" title="${this.ctrl.escapeHtml(frente)}">${this.ctrl.escapeHtml(frente)}</span>
                              <span class="font-mono text-[10px] text-slate-500 shrink-0 whitespace-nowrap flex items-center gap-1.5">
                                <strong class="text-slate-800">${mf.progressoMedio}%</strong>
                                <span class="text-slate-300">|</span>
                                <span>${prazoF}</span>
                              </span>
                            </div>
                            <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/60">
                              <div class="${corBarraFrente} h-2 rounded-full transition-all duration-300" style="width: ${mf.progressoMedio}%;"></div>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                </div>

                <!-- CARDS DE DIMENSÃO DE CONTROLE (ALTURA E HIERARQUIA UNIFORMES) -->
                <div class="grid grid-cols-3 gap-2.5 text-center select-none">
                  <div class="${m.cardCronogramaBg} rounded-xl p-3 shadow-xs flex flex-col justify-center items-center gap-1 min-h-[84px]">
                    <span class="text-sm font-extrabold tracking-tight leading-tight">${m.statusGeral.texto}</span>
                    <span class="text-[9px] font-bold uppercase tracking-wider opacity-85">Cronograma</span>
                  </div>
                  <div class="bg-emerald-600 text-white rounded-xl p-3 shadow-xs flex flex-col justify-center items-center gap-1 min-h-[84px]">
                    <span class="text-xl font-extrabold font-mono leading-none">${m.progressoMedio}%</span>
                    <span class="text-[9px] font-bold uppercase tracking-wider opacity-90">Entregas</span>
                  </div>
                  <div class="${m.riscos.length > 0 ? 'bg-amber-400 text-slate-950' : 'bg-emerald-600 text-white'} rounded-xl p-3 shadow-xs flex flex-col justify-center items-center gap-1 min-h-[84px]">
                    <span class="text-xl font-extrabold font-mono leading-none">${m.riscos.length}</span>
                    <span class="text-[9px] font-bold uppercase tracking-wider opacity-85">Riscos / Atenção</span>
                  </div>
                </div>
              </div>

              <!-- Coluna Direita: Resumo, Realizações, Próximos Passos e Riscos -->
              <div class="lg:col-span-8 space-y-4">
                
                <!-- Overview com Edição de Texto -->
                <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-card space-y-2.5">
                  <div class="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <h5 class="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <i class="fa-solid fa-align-left text-indigo-600"></i>
                      <span>Resumo Executivo (Overview)</span>
                    </h5>
                    <div class="flex items-center gap-1.5">
                      ${!this.editandoOverview ? `
                        <button 
                          type="button" 
                          onclick="app.visaoExecutivaComponent.alternarEdicaoOverview(true)" 
                          class="btn-editar-bloco text-slate-400 hover:text-indigo-700 p-1 rounded transition text-xs flex items-center gap-1 font-sans cursor-pointer" 
                          title="Editar resumo executivo"
                        >
                          <i class="fa-solid fa-pen-to-square text-[11px]"></i>
                          <span class="text-[10px] font-medium hidden sm:inline">Editar</span>
                        </button>
                      ` : ''}
                      <span class="text-[10px] text-slate-400 font-mono">Síntese de Portfólio</span>
                    </div>
                  </div>

                  ${this.editandoOverview ? `
                    <div class="space-y-2 pt-1">
                      <textarea 
                        id="textareaOverview" 
                        rows="4" 
                        class="w-full px-3 py-2 border border-indigo-300 rounded-xl text-xs bg-white text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none leading-relaxed shadow-2xs font-sans" 
                        placeholder="Escreva o resumo executivo geral..."
                      >${this.ctrl.escapeHtml(textoOverviewFinal)}</textarea>

                      <div class="flex items-center justify-between gap-2 pt-0.5">
                        <button 
                          type="button" 
                          onclick="app.visaoExecutivaComponent.restaurarOverviewPadrao()" 
                          class="text-[10px] text-slate-500 hover:text-slate-800 font-medium underline cursor-pointer"
                        >
                          Restaurar Padrão
                        </button>

                        <div class="flex items-center gap-1.5">
                          <button 
                            type="button" 
                            onclick="app.visaoExecutivaComponent.alternarEdicaoOverview(false)" 
                            class="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg text-[11px] font-medium transition cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button 
                            type="button" 
                            onclick="
                              const txt = document.getElementById('textareaOverview').value;
                              app.visaoExecutivaComponent.salvarEdicaoOverview(txt);
                            " 
                            class="px-3.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold transition shadow-2xs cursor-pointer active:scale-95"
                          >
                            Salvar
                          </button>
                        </div>
                      </div>
                    </div>
                  ` : `
                    <p class="text-xs text-slate-700 leading-relaxed font-sans bg-slate-50/70 p-3 rounded-xl border border-slate-200/60">
                      ${this.ctrl.escapeHtml(textoOverviewFinal)}
                    </p>
                  `}
                </div>

                <!-- Realizações & Próximos Passos (Cards limpos, sem aninhamento e badges horizontais) -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  
                  <!-- Realizações -->
                  <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-card flex flex-col gap-3">
                    <div class="border-b border-slate-100 pb-2.5 flex items-center justify-between gap-2">
                      <h5 class="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5 min-w-0">
                        <span class="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center text-[11px] shrink-0">
                          <i class="fa-solid fa-circle-check"></i>
                        </span>
                        <span class="truncate">Realizações</span>
                      </h5>
                      ${!this.editandoEntregaConsolidada && m.realizacoes.length > 0 ? `
                        <button 
                          type="button" 
                          onclick="app.visaoExecutivaComponent.alternarEdicaoEntregaConsolidada(true)" 
                          class="btn-editar-bloco text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-lg transition text-xs flex items-center gap-1 font-sans cursor-pointer shrink-0" 
                          title="Editar itens entregues"
                        >
                          <i class="fa-solid fa-pen-to-square text-[11px]"></i>
                          <span class="text-[10px] font-medium">Editar</span>
                        </button>
                      ` : ''}
                    </div>
                    ${m.realizacoes.length === 0 ? `
                      <div class="py-8 text-center text-slate-400 text-xs flex-1 flex flex-col items-center justify-center gap-1">
                        <i class="fa-regular fa-circle-check text-lg text-slate-300"></i>
                        <span>Nenhuma entrega concluída no período selecionado.</span>
                      </div>
                    ` : m.realizacoes.map(item => {
                      const bulletsParaEdicao = (item.itensDestaque || []).map(b => {
                        if (typeof b === 'object') {
                          const idStr = b.id ? `#${b.id} ` : '';
                          const dataStr = b.dataConclusao ? ` | ${b.dataConclusao}` : '';
                          return `${idStr}${b.titulo}${dataStr}`;
                        }
                        return String(b);
                      }).join('\n');

                      return `
                        <div class="bg-emerald-50/50 border border-emerald-100 rounded-xl px-3 py-1.5">
                          <span class="text-[11px] font-medium text-emerald-900">${this.ctrl.escapeHtml(item.prazoFormatado || item.subtitulo)}</span>
                        </div>

                        ${this.editandoEntregaConsolidada ? `
                          <div class="space-y-2 bg-emerald-50/30 p-3 rounded-xl border border-emerald-200 animate-modal">
                            <div class="flex items-center justify-between gap-2">
                              <label class="text-[11px] font-semibold text-emerald-900">Editar Entregas (1 item por linha):</label>
                              <span class="text-[10px] text-slate-400 font-mono">Título | Data</span>
                            </div>
                            <textarea 
                              id="txtEdicaoEntregaBullets" 
                              rows="4" 
                              class="w-full p-2.5 text-xs bg-white border border-emerald-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 font-sans leading-relaxed shadow-2xs"
                              placeholder="Ex: #101 Nova feature de integração | 15/10/2026"
                            >${this.ctrl.escapeHtml(bulletsParaEdicao)}</textarea>
                            <div class="flex items-center justify-between pt-1">
                              <button 
                                type="button" 
                                onclick="app.visaoExecutivaComponent.restaurarEntregaConsolidadaPadrao()" 
                                class="text-[11px] text-slate-500 hover:text-rose-600 underline cursor-pointer"
                              >
                                Restaurar Automático
                              </button>
                              <div class="flex items-center gap-1.5">
                                <button 
                                  type="button" 
                                  onclick="app.visaoExecutivaComponent.alternarEdicaoEntregaConsolidada(false)" 
                                  class="px-2.5 py-1 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-medium cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button 
                                  type="button" 
                                  onclick="app.visaoExecutivaComponent.salvarEdicaoEntregaConsolidada(document.getElementById('txtEdicaoEntregaBullets').value)" 
                                  class="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer"
                                >
                                  Salvar Itens
                                </button>
                              </div>
                            </div>
                          </div>
                        ` : `
                          <ul class="space-y-2 text-xs text-slate-700 flex-1">
                            ${item.itensDestaque && item.itensDestaque.length > 0 ? item.itensDestaque.map(b => `
                              <li class="flex items-start gap-2 p-2 rounded-lg bg-slate-50/70 border border-slate-100">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                                <div class="flex-1 min-w-0 leading-snug">
                                  <div class="text-slate-800 font-medium">
                                    ${typeof b === 'object' && b.id ? `<span class="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1 py-0.2 rounded mr-1">#${this.ctrl.escapeHtml(b.id)}</span>` : ''}
                                    <span>${typeof b === 'object' ? this.ctrl.escapeHtml(b.titulo) : this.ctrl.escapeHtml(b)}</span>
                                  </div>
                                  ${typeof b === 'object' && b.dataConclusao ? `
                                    <div class="text-[10px] font-mono text-slate-400 mt-0.5">Entregue em ${this.ctrl.escapeHtml(b.dataConclusao)}</div>
                                  ` : ''}
                                </div>
                              </li>
                            `).join('') : '<li class="text-slate-400 italic text-[11px] py-2">Nenhuma entrega concluída no período.</li>'}
                          </ul>
                        `}
                      `;
                    }).join('')}
                  </div>

                  <!-- Próximos Passos -->
                  <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-card flex flex-col gap-3">
                    <div class="border-b border-slate-100 pb-2.5 flex items-center justify-between gap-2">
                      <h5 class="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5 min-w-0">
                        <span class="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200/80 flex items-center justify-center text-[11px] shrink-0">
                          <i class="fa-solid fa-forward"></i>
                        </span>
                        <span class="truncate">Próximos Passos</span>
                      </h5>
                      ${!this.editandoProximosPassos && m.proximosPassos.length > 0 ? `
                        <button 
                          type="button" 
                          onclick="app.visaoExecutivaComponent.alternarEdicaoProximosPassos(true)" 
                          class="btn-editar-bloco text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 px-2 py-1 rounded-lg transition text-xs flex items-center gap-1 font-sans cursor-pointer shrink-0" 
                          title="Editar próximos passos"
                        >
                          <i class="fa-solid fa-pen-to-square text-[11px]"></i>
                          <span class="text-[10px] font-medium">Editar</span>
                        </button>
                      ` : ''}
                    </div>
                    ${m.proximosPassos.length === 0 ? `
                      <div class="py-8 text-center text-slate-400 text-xs flex-1 flex flex-col items-center justify-center gap-1">
                        <i class="fa-regular fa-flag text-lg text-slate-300"></i>
                        <span>Não há demandas pendentes registradas no portfólio.</span>
                      </div>
                    ` : m.proximosPassos.map(item => {
                      const bulletsParaEdicao = (item.itensDestaque || []).map(b => {
                        if (typeof b === 'object') {
                          const idStr = b.id ? `#${b.id} ` : '';
                          const infoStr = b.responsavel ? ` | ${b.responsavel}${b.dataProgramada ? ' - ' + b.dataProgramada : ''}` : '';
                          return `${idStr}${b.titulo}${infoStr}`;
                        }
                        return String(b);
                      }).join('\n');

                      return `
                        <div class="bg-indigo-50/50 border border-indigo-100 rounded-xl px-3 py-1.5">
                          <span class="text-[11px] font-medium text-indigo-900">${this.ctrl.escapeHtml(item.subtitulo)}</span>
                        </div>

                        ${this.editandoProximosPassos ? `
                          <div class="space-y-2 bg-indigo-50/30 p-3 rounded-xl border border-indigo-200 animate-modal">
                            <div class="flex items-center justify-between gap-2">
                              <label class="text-[11px] font-semibold text-indigo-900">Editar Próximos Passos (1 item por linha):</label>
                              <span class="text-[10px] text-slate-400 font-mono">Título | Resp. - Data</span>
                            </div>
                            <textarea 
                              id="txtEdicaoProximosBullets" 
                              rows="4" 
                              class="w-full p-2.5 text-xs bg-white border border-indigo-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 font-sans leading-relaxed shadow-2xs"
                              placeholder="Ex: #102 Homologação em UAT | Carlos - 20/11/2026"
                            >${this.ctrl.escapeHtml(bulletsParaEdicao)}</textarea>
                            <div class="flex items-center justify-between pt-1">
                              <button 
                                type="button" 
                                onclick="app.visaoExecutivaComponent.restaurarProximosPassosPadrao()" 
                                class="text-[11px] text-slate-500 hover:text-rose-600 underline cursor-pointer"
                              >
                                Restaurar Automático
                              </button>
                              <div class="flex items-center gap-1.5">
                                <button 
                                  type="button" 
                                  onclick="app.visaoExecutivaComponent.alternarEdicaoProximosPassos(false)" 
                                  class="px-2.5 py-1 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-medium cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button 
                                  type="button" 
                                  onclick="app.visaoExecutivaComponent.salvarEdicaoProximosPassos(document.getElementById('txtEdicaoProximosBullets').value)" 
                                  class="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer"
                                >
                                  Salvar Itens
                                </button>
                              </div>
                            </div>
                          </div>
                        ` : `
                          <ul class="space-y-2 text-xs text-slate-700 flex-1">
                            ${item.itensDestaque && item.itensDestaque.length > 0 ? item.itensDestaque.map(b => `
                              <li class="flex items-start gap-2 p-2 rounded-lg ${b.atrasado ? 'bg-rose-50/50 border border-rose-100' : 'bg-slate-50/70 border border-slate-100'}">
                                <span class="w-1.5 h-1.5 rounded-full ${b.atrasado ? 'bg-rose-500' : 'bg-indigo-500'} mt-1.5 shrink-0"></span>
                                <div class="flex-1 min-w-0 leading-snug">
                                  <div class="text-slate-800 font-medium">
                                    ${typeof b === 'object' && b.id ? `<span class="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1 py-0.2 rounded mr-1">#${this.ctrl.escapeHtml(b.id)}</span>` : ''}
                                    <span>${typeof b === 'object' ? this.ctrl.escapeHtml(b.titulo) : this.ctrl.escapeHtml(b)}</span>
                                  </div>
                                  ${typeof b === 'object' ? `
                                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] font-mono text-slate-500">
                                      ${b.responsavel ? `<span>${this.ctrl.escapeHtml(b.responsavel)}</span>` : ''}
                                      ${b.responsavel && b.dataProgramada ? '<span class="text-slate-300">•</span>' : ''}
                                      ${b.dataProgramada ? `<span>Prog: ${this.ctrl.escapeHtml(b.dataProgramada)}</span>` : ''}
                                      ${b.dataReplanejada ? `<span class="text-rose-700 font-semibold">• Replan: ${this.ctrl.escapeHtml(b.dataReplanejada)}</span>` : ''}
                                      ${b.atrasado ? `<span class="px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 border border-rose-200 font-sans font-bold text-[9px] whitespace-nowrap">${b.replanejado ? 'Atrasado (Replan.)' : 'Atrasado'}</span>` : ''}
                                    </div>
                                  ` : ''}
                                </div>
                              </li>
                            `).join('') : '<li class="text-slate-400 italic text-[11px] py-2">Nenhum próximo passo pendente.</li>'}
                          </ul>
                        `}
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- Riscos & Pontos de Atenção -->
                <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-card space-y-3">
                  <div class="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
                    <h5 class="font-bold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <span class="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center text-[11px] shrink-0">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                      </span>
                      <span>Riscos e Pontos de Atenção</span>
                      <span class="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">${m.riscos.length}</span>
                    </h5>
                    <button 
                      type="button" 
                      onclick="document.getElementById('formNovoRiscoExec')?.classList.toggle('hidden')" 
                      class="btn-incluir-risco px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-semibold text-[11px] transition flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer shrink-0"
                    >
                      <i class="fa-solid fa-plus text-[10px]"></i>
                      <span>Adicionar Item</span>
                    </button>
                  </div>

                  <div id="formNovoRiscoExec" class="hidden bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <select id="inputRiscoCategoria" class="sm:col-span-3 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none">
                        <option value="Ponto de Atenção">Ponto de Atenção</option>
                        <option value="Risco">Risco</option>
                        <option value="Impedimento">Impedimento</option>
                      </select>
                      <input type="text" id="inputRiscoIniciativa" placeholder="Iniciativa / Frente..." class="sm:col-span-5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none">
                      <select id="inputRiscoImpacto" class="sm:col-span-2 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none">
                        <option value="Médio">Médio</option>
                        <option value="Alto">Alto</option>
                        <option value="Baixo">Baixo</option>
                      </select>
                      <input type="date" id="inputRiscoDataFinal" class="sm:col-span-2 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono outline-none cursor-pointer">
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input type="text" id="inputRiscoMotivo" placeholder="Descrição do risco, dependência ou gargalo..." class="sm:col-span-8 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none">
                      <button 
                        type="button" 
                        id="btnCancelarEdicaoRisco"
                        onclick="app.visaoExecutivaComponent.cancelarEdicaoRisco()"
                        class="hidden sm:col-span-2 px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-lg font-medium text-xs transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button 
                        type="button" 
                        id="btnSalvarRiscoExec" 
                        onclick="
                          const cat = document.getElementById('inputRiscoCategoria').value;
                          const ini = document.getElementById('inputRiscoIniciativa').value;
                          const mot = document.getElementById('inputRiscoMotivo').value;
                          const imp = document.getElementById('inputRiscoImpacto').value;
                          const dt = document.getElementById('inputRiscoDataFinal').value;
                          app.visaoExecutivaComponent.salvarRiscoManual(cat, ini, mot, imp, dt);
                        " 
                        class="sm:col-span-2 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs transition active:scale-95 cursor-pointer"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>

                  ${m.riscos.length === 0 ? `
                    <div class="py-6 text-center text-slate-400 text-xs">
                      Nenhum risco ou ponto de atenção registrado para esta visão.
                    </div>
                  ` : `
                    <div class="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
                      ${m.riscos.map(r => `
                        <div class="py-2.5 flex items-start justify-between gap-3 text-xs hover:bg-slate-50/80 px-2 rounded-lg transition group">
                          <div class="space-y-1 min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-1.5">
                              <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${r.impacto === 'Alto' ? 'bg-rose-100 text-rose-800 border border-rose-200' : (r.impacto === 'Baixo' ? 'bg-slate-100 text-slate-700 border border-slate-200' : 'bg-amber-100 text-amber-800 border border-amber-200')}">
                                ${this.ctrl.escapeHtml(r.categoria || 'Atenção')} • ${this.ctrl.escapeHtml(r.impacto || 'Médio')}
                              </span>
                              <strong class="text-slate-800 truncate">${this.ctrl.escapeHtml(r.iniciativa)}</strong>
                              ${r.prazo && r.prazo !== '--' ? `<span class="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200 whitespace-nowrap">${this.ctrl.escapeHtml(r.prazo)}</span>` : ''}
                            </div>
                            <p class="text-slate-600 leading-snug">${this.ctrl.escapeHtml(r.motivo)}</p>
                          </div>
                          ${r.id && String(r.id).startsWith('custom_') ? `
                            <div class="flex items-center gap-1 shrink-0">
                              <button 
                                type="button" 
                                onclick="app.visaoExecutivaComponent.iniciarEdicaoRisco('${this.ctrl.escapeAttrJs(r.id)}')" 
                                class="text-slate-300 hover:text-indigo-600 p-1 rounded transition text-xs cursor-pointer"
                                title="Editar"
                              >
                                <i class="fa-solid fa-pen-to-square"></i>
                              </button>
                              <button 
                                type="button" 
                                onclick="app.visaoExecutivaComponent.removerRisco('${this.ctrl.escapeAttrJs(r.id)}')" 
                                class="text-slate-300 hover:text-rose-600 p-1 rounded transition text-xs cursor-pointer"
                                title="Remover"
                              >
                                <i class="fa-solid fa-trash-can"></i>
                              </button>
                            </div>
                          ` : ''}
                        </div>
                      `).join('')}
                    </div>
                  `}
                </div>
              </div>
            </div>
          </div>

          <!-- SLIDE 2: CRONOGRAMA GANTT -->
          <div id="slide2CronogramaGantt" class="slide-executivo ${this.abaSlideB === 2 ? '' : 'hidden'}">
            ${this.gerarHtmlGantt(this.obterItensSelecionados(false))}
          </div>
          <div id="slide3CronogramaGanttDetalhado" class="${this.abaSlideB === 3 ? '' : 'hidden'}">
            ${this.gerarHtmlGanttDetalhado(this.obterItensSelecionados(false))}
          </div>
        </div>
      </div>
    `;
  },

  renderizarModeloSlides(container, headerSub) {
    const frentesAtivas = this.obterFrentesAtivasNaApresentacao();
    const frenteAtual = frentesAtivas[this.slideAtual] || frentesAtivas[0];
    const itens = this.obterItensCadeia(frenteAtual, true);
    const m = this.calcularMetricas(itens);

    if (headerSub) {
      headerSub.innerText = `Apresentação Slide-by-Slide: Frente ${this.slideAtual + 1} de ${frentesAtivas.length}`;
    }

    container.innerHTML = `
      <div class="space-y-4 max-w-4xl mx-auto">
        <div class="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-3 shadow-2xs">
          <button 
            type="button" 
            onclick="app.visaoExecutivaComponent.voltarParaSelecao()" 
            class="px-2.5 py-1 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
          >
            <i class="fa-solid fa-arrow-left text-[10px]"></i>
            <span>Voltar</span>
          </button>
          <div class="flex items-center gap-2">
            <button 
              type="button" 
              onclick="app.visaoExecutivaComponent.mudarSlide(-1)" 
              ${this.slideAtual === 0 ? 'disabled' : ''} 
              class="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition"
            >
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <span class="text-xs font-mono font-bold text-slate-700">${this.slideAtual + 1} / ${frentesAtivas.length}</span>
            <button 
              type="button" 
              onclick="app.visaoExecutivaComponent.mudarSlide(1)" 
              ${this.slideAtual >= frentesAtivas.length - 1 ? 'disabled' : ''} 
              class="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition"
            >
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </div>

        <div class="bg-white border border-slate-200 rounded-3xl p-6 shadow-card space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span class="text-[10px] font-mono text-indigo-600 font-bold uppercase tracking-wider block">Frente de Entrega</span>
              <h3 class="text-xl font-extrabold text-slate-900 tracking-tight">${this.ctrl.escapeHtml(frenteAtual)}</h3>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-slate-400 uppercase font-semibold block">Progresso Real</span>
              <span class="text-2xl font-black text-emerald-700 font-mono">${m.progressoMedio}%</span>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span class="text-xs text-slate-500 block">Total de Atividades</span>
              <strong class="text-base text-slate-900 font-mono">${m.total}</strong>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span class="text-xs text-slate-500 block">Concluídas</span>
              <strong class="text-base text-emerald-700 font-mono">${m.concluidas}</strong>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span class="text-xs text-slate-500 block">Em Andamento</span>
              <strong class="text-base text-blue-700 font-mono">${m.emAndamento}</strong>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};

window.VisaoExecutivaSlidesRenderer = VisaoExecutivaSlidesRenderer;