// js/controllers/components/detalhesModalComponent.js
class DetalhesModalComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.detalheItemAtual = null;
    this.etapasDetalhesOriginais = [];
  }

  _gerarOpcoesSubetapas(valorSelecionado = '') {
    return window.UiUtils ? window.UiUtils.gerarOpcoesSubetapas(this.ctrl.configuracoes, valorSelecionado) : '';
  }

  // ================= MODAL DETALHES & FILTROS DE ETAPAS =================
  abrirModalDetalhesId(id) {
    const idNormalizado = window.DataUtils ? window.DataUtils.normalizarId(id) : String(id).trim();
    const item = this.ctrl.bancoDados.find(x => (window.DataUtils ? window.DataUtils.normalizarId(x.id) : String(x.id).trim()) === idNormalizado);
    if (!item) return;
    this.ctrl.recalcularProgressoItem(item);
    this.detalheItemAtual = item;
    const isPendencia = item.tipo === 'Pendência';

    this.ctrl._setText('detalheBadgeIdHeader', item.id);
    document.getElementById('detalheBadgeTipoHeader')?.classList.toggle('hidden', !isPendencia);
    this.ctrl._setText('detalheTitulo', item.titulo);
    this.ctrl._setText('detalheMacroCadeiaValor', item.macroCadeiaValor || '--');
    this.ctrl._setText('detalheCadeiaValor', item.cadeiaValor);
    this.ctrl._setText('detalheArea', item.area || '--');

    const badgeEquipeWrap = document.getElementById('detalheBadgeEquipeWrapper');
    if (badgeEquipeWrap) badgeEquipeWrap.classList.toggle('hidden', isPendencia && !item.equipe);
    this.ctrl._setText('detalheEquipe', item.equipe || '--');

    const blocoTimeTec = document.getElementById('blocoDetalhesTimeTecnico');
    if (blocoTimeTec) blocoTimeTec.classList.toggle('hidden', isPendencia);

    const blocoObs = document.getElementById('blocoDetalhesObservacoes');
    if (blocoObs) {
      const textoObs = item.observacoes && String(item.observacoes).trim() !== '' ? String(item.observacoes).trim() : '';
      if (textoObs || isPendencia) {
        this.ctrl._setText('detalheObservacoesTexto', textoObs || 'Sem observações registradas.');
        blocoObs.classList.remove('hidden');
      } else {
        blocoObs.classList.add('hidden');
      }
    }

    this.renderizarChecklistDetalheModal(item);
    this.renderizarVinculosProjetoPendenciaDetalhe(item);

    const blocoEtapas = document.getElementById('blocoDetalhesEtapas');
    if (blocoEtapas) blocoEtapas.classList.toggle('hidden', isPendencia);

    this.ctrl._setText('detalheStatus', this.ctrl.normalizarStatus(item.status));
    this.ctrl._setText('detalheResponsavel', item.responsavel);
    this.ctrl._setText('detalhePrazoInicio', item.prazoInicio ? this.ctrl.formatarMesAno(item.prazoInicio) : '--');
    this.ctrl._setText('detalhePrazo', this.ctrl.formatarMesAno(item.prazo));
    this.ctrl._setText('detalheConclusao', item.conclusao ? this.ctrl.formatarMesAno(item.conclusao) : 'Não concluído');
    this.ctrl._setText('detalheLiderProtheus', item.liderTechProtheus || 'Não informado');
    this.ctrl._setText('detalheLiderWebtrade', item.liderTechWebtrade || 'Não informado');
    this.ctrl._setText('detalheDesenvolvedor', item.desenvolvedor || 'Não informado');
    const badgePrioHeader = document.getElementById('detalhePrioridadeBadgeHeader');
    if (badgePrioHeader) badgePrioHeader.innerHTML = this.ctrl.gerarBadgePrioridade(item.prioridade);

    const etapas = isPendencia
      ? []
      : ((item.etapasCiclo && Array.isArray(item.etapasCiclo) && item.etapasCiclo.length > 0)
        ? JSON.parse(JSON.stringify(item.etapasCiclo))
        : [{
            id: 1,
            titulo: '',
            nome: item.etapa || 'Dev',
            prioridade: '',
            dataInicio: item.dataInicio || item.etapaInicio || '',
            dataProgramada: item.etapaInicio,
            dataReplanejada: item.etapaReplanejada || '',
            dataEntrega: item.etapaFim,
            concluida: Boolean(item.etapaFim || item.status === 'Concluído'),
            obs: item.etapaObs
          }]);
    this.etapasDetalhesOriginais = etapas;

    const inputBusca = document.getElementById('filtroBuscaEtapaDetalhes');
    const selPrio = document.getElementById('filtroPrioridadeEtapaDetalhes');
    const selFase = document.getElementById('filtroFaseEtapaDetalhes') || document.getElementById('filtroStatusEtapaDetalhes');
    if (inputBusca) inputBusca.value = '';
    if (selPrio) selPrio.value = '';

    if (selFase) {
      const fasesConfig = (this.ctrl.configuracoes.etapas || []).map(e => typeof e === 'string' ? e : e.nome);
      const fasesDaAtividade = etapas.map(e => e.nome).filter(Boolean);
      const todasFases = [...new Set([...fasesConfig, ...fasesDaAtividade])];
      selFase.innerHTML = '<option value="">Todas as Fases</option>' +
        todasFases.map(fase => `<option value="${this.ctrl.escapeHtml(fase)}">${this.ctrl.escapeHtml(fase)}</option>`).join('');
      selFase.value = '';
    }
    this.renderizarEtapasDetalheModal();
    const prog = Math.min(100, Math.max(0, parseInt(item.progresso, 10) || 0));
    this.ctrl._setText('detalheProgressoPct', `${prog}%`);
    const barraProg = document.getElementById('detalheProgressoBarra');
    if (barraProg) barraProg.style.width = `${prog}%`;
    const btnEditar = document.getElementById('btnEditarPeloDetalhe');
    if (btnEditar) {
      btnEditar.onclick = () => {
        this.fecharModalDetalhesId();
        this.ctrl.abrirModalEdicao(item.id);
      };
    }
    document.getElementById('modalDetalhesId')?.classList.remove('hidden');
  }

  fecharModalDetalhesId() {
    this.detalheItemAtual = null;
    this.etapasDetalhesOriginais = [];
    document.getElementById('modalDetalhesId')?.classList.add('hidden');
  }

  renderizarVinculosProjetoPendenciaDetalhe(item = this.detalheItemAtual) {
    const normalizar = v => (window.DataUtils ? window.DataUtils.normalizarId(v) : String(v || '').trim());
    const isPendencia = item && item.tipo === 'Pendência';
    const btnProjVinc = document.getElementById('detalheProjetoVinculadoBtn');
    const txtProjVinc = document.getElementById('detalheProjetoVinculadoTexto');
    const blocoPendVinc = document.getElementById('blocoDetalhesPendenciasVinculadas');
    const listaPendVinc = document.getElementById('detalhePendenciasVinculadasLista');
    const badgePendVinc = document.getElementById('detalhePendenciasVinculadasBadge');

    if (btnProjVinc) {
      const projId = isPendencia ? normalizar(item.projetoId || '') : '';
      const projRef = projId
        ? (this.ctrl.bancoDados || []).find(x => normalizar(x.id) === projId && x.tipo !== 'Pendência')
        : null;
      if (projRef) {
        btnProjVinc.classList.remove('hidden');
        if (txtProjVinc) txtProjVinc.innerText = `Projeto #${projRef.id} — ${projRef.titulo}`;
        btnProjVinc.onclick = () => this.abrirModalDetalhesId(projRef.id);
      } else {
        btnProjVinc.classList.add('hidden');
        btnProjVinc.onclick = null;
      }
    }

    if (blocoPendVinc && listaPendVinc) {
      if (isPendencia || !item) {
        blocoPendVinc.classList.add('hidden');
        listaPendVinc.innerHTML = '';
        return;
      }
      const idProj = normalizar(item.id);
      const pendencias = (this.ctrl.bancoDados || []).filter(
        x => x.tipo === 'Pendência' && normalizar(x.projetoId || '') === idProj
      );
      if (pendencias.length === 0) {
        blocoPendVinc.classList.add('hidden');
        listaPendVinc.innerHTML = '';
        return;
      }
      if (badgePendVinc) {
        badgePendVinc.innerText = `${pendencias.length} ${pendencias.length === 1 ? 'pendência' : 'pendências'}`;
      }
      listaPendVinc.innerHTML = pendencias.map(p => {
        const pId = normalizar(p.id);
        const statusNorm = this.ctrl.normalizarStatus(p.status);
        const prog = Math.min(100, Math.max(0, parseInt(p.progresso, 10) || 0));
        return `
          <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-amber-200/80 bg-white hover:bg-amber-50/50 transition">
            <button
              type="button"
              onclick="app.abrirModalDetalhesId('${this.ctrl.escapeAttrJs(pId)}')"
              class="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
              title="Abrir detalhes da pendência #${this.ctrl.escapeHtml(pId)}"
            >
              <span class="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 shrink-0">#${this.ctrl.escapeHtml(pId)}</span>
              <span class="text-xs font-semibold text-slate-800 truncate">${this.ctrl.escapeHtml(p.titulo)}</span>
            </button>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-[10px] text-slate-500 font-medium">${this.ctrl.escapeHtml(statusNorm)}</span>
              <span class="font-mono text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">${prog}%</span>
              <button
                type="button"
                onclick="app.fecharModalDetalhesId(); app.abrirModalEdicao('${this.ctrl.escapeAttrJs(pId)}')"
                class="text-slate-400 hover:text-emerald-700 p-1 rounded hover:bg-emerald-50 transition cursor-pointer"
                title="Editar pendência #${this.ctrl.escapeHtml(pId)}"
              >
                <i class="fa-solid fa-pen text-[10px]"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
      blocoPendVinc.classList.remove('hidden');
    }
  }

  renderizarChecklistDetalheModal(item = this.detalheItemAtual) {
    const bloco = document.getElementById('blocoDetalhesChecklistPendencia');
    const listaEl = document.getElementById('detalheChecklistLista');
    const badgeEl = document.getElementById('detalheChecklistBadge');
    if (!bloco || !listaEl) return;

    const isPendencia = item && item.tipo === 'Pendência';
    const checklist = Array.isArray(item?.checklistPendencia) ? item.checklistPendencia : [];

    if (!isPendencia || checklist.length === 0) {
      bloco.classList.add('hidden');
      listaEl.innerHTML = '';
      return;
    }

    const total = checklist.length;
    const feitas = checklist.filter(c => Boolean(c.concluida)).length;
    const pct = Math.round((feitas / total) * 100);

    if (badgeEl) {
      badgeEl.innerText = `${feitas}/${total} • ${pct}%`;
      badgeEl.className = pct === 100
        ? 'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200'
        : 'text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
    }

    listaEl.innerHTML = checklist.map((c, idx) => `
      <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${c.concluida ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40 hover:bg-amber-50/40'} cursor-pointer transition select-none">
        <span class="flex items-center gap-2 min-w-0">
          <input
            type="checkbox"
            ${c.concluida ? 'checked' : ''}
            onchange="app.aoAlternarChecklistDetalhe(${idx}, this.checked)"
            class="rounded text-emerald-600 focus:ring-0 cursor-pointer h-3.5 w-3.5 shrink-0"
          >
          <span class="text-xs ${c.concluida ? 'line-through text-slate-400' : 'text-slate-800 font-medium'} break-words">${this.ctrl.escapeHtml(c.titulo)}</span>
        </span>
        <span class="text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${c.concluida ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
          ${c.concluida ? 'Finalizado' : 'Pendente'}
        </span>
      </label>
    `).join('');

    bloco.classList.remove('hidden');
  }

  async aoAlternarChecklistDetalhe(idx, checado) {
    const item = this.detalheItemAtual;
    if (!item || !Array.isArray(item.checklistPendencia) || !item.checklistPendencia[idx]) return;

    item.checklistPendencia[idx].concluida = Boolean(checado);
    const total = item.checklistPendencia.length;
    const feitas = item.checklistPendencia.filter(c => Boolean(c.concluida)).length;
    const pct = total > 0 ? Math.round((feitas / total) * 100) : 0;

    if (pct === 100) {
      item.status = 'Concluído';
    } else if (feitas > 0 && (this.ctrl.normalizarStatus(item.status) === 'Não iniciado' || this.ctrl.normalizarStatus(item.status) === 'Concluído')) {
      item.status = 'Em Andamento';
    } else if (feitas === 0 && this.ctrl.normalizarStatus(item.status) === 'Concluído') {
      item.status = 'Em Andamento';
    }

    this.ctrl.recalcularProgressoItem(item);
    this.renderizarChecklistDetalheModal(item);

    const prog = Math.min(100, Math.max(0, parseInt(item.progresso, 10) || 0));
    this.ctrl._setText('detalheProgressoPct', `${prog}%`);
    const barraProg = document.getElementById('detalheProgressoBarra');
    if (barraProg) barraProg.style.width = `${prog}%`;
    this.ctrl._setText('detalheStatus', this.ctrl.normalizarStatus(item.status));

    this.ctrl.notificarAtualizacaoDados({ evento: 'dados:atualizados', atualizarFiltros: false });
    await this.ctrl.salvarAtividadeCloud(item.id, { atualizarContador: false });
  }

  // ================= MODAL DE EDIÇÃO RÁPIDA DE ETAPA INDIVIDUAL =================
  fecharModalEdicaoEtapaIndividual() {
    const modal = document.getElementById('modalEdicaoEtapaIndividual');
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  aoAlternarConclusaoModalEtapaRapida(checado) {
    const inputEntrega = document.getElementById('editEtapaDataEntrega');
    if (inputEntrega) {
      if (checado && !inputEntrega.value) {
        inputEntrega.value = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
      } else if (!checado && inputEntrega.value) {
        inputEntrega.value = '';
      }
    }
  }

  // ================= MODAL DE EDIÇÃO RÁPIDA DE ETAPA INDIVIDUAL =================
  popularSelectAtividadesDependencia(selectEl, atividadeIdAtual, idSelecionado) {
    if (!selectEl) return;
    const banco = this.ctrl.bancoDados || [];
    let html = '<option value="">Selecione a atividade...</option>';
    const idSelNorm = String(idSelecionado || '').trim();
    banco.forEach(it => {
      const itIdNorm = String(it.id).trim();
      const eMesma = itIdNorm === String(atividadeIdAtual).trim();
      const rotulo = `#${it.id} - ${it.titulo}${eMesma ? ' (Esta atividade)' : ''}`;
      const selected = itIdNorm === idSelNorm ? 'selected' : '';
      html += `<option value="${this.ctrl.escapeAttrJs(it.id)}" ${selected}>${this.ctrl.escapeHtml(rotulo)}</option>`;
    });
    selectEl.innerHTML = html;
    if (idSelNorm) {
      selectEl.value = idSelNorm;
    }
  }

  popularSelectEtapasDependencia(selectEl, atividadeAlvoId, etapaIndexAtual, nomeSelecionado = '') {
    if (!selectEl) return;
    const idLimpo = String(atividadeAlvoId || '').trim();
    if (!idLimpo) {
      selectEl.innerHTML = '<option value="">Selecione uma atividade antes...</option>';
      return;
    }
    const itemAlvo = (this.ctrl.bancoDados || []).find(x => String(x.id).trim() === idLimpo);
    if (!itemAlvo) {
      selectEl.innerHTML = '<option value="">Atividade não localizada</option>';
      return;
    }
    const ativIdModalAtual = String(document.getElementById('editEtapaAtividadeId')?.value || '').trim();
    const idxAtualNum = parseInt(etapaIndexAtual !== undefined && etapaIndexAtual !== null ? etapaIndexAtual : document.getElementById('editEtapaIndex')?.value, 10);
    const etapas = (itemAlvo.etapasCiclo && Array.isArray(itemAlvo.etapasCiclo) && itemAlvo.etapasCiclo.length > 0)
      ? itemAlvo.etapasCiclo
      : [{ nome: itemAlvo.etapa || 'Dev', titulo: itemAlvo.titulo || 'Etapa Principal' }];

    let html = '<option value="">Selecione a etapa...</option>';
    let etapasValidasCount = 0;
    const selNorm = String(nomeSelecionado || '').trim().toLowerCase();

    etapas.forEach((et, idx) => {
      const isMesmaEtapa = (idLimpo === ativIdModalAtual) && (idx === idxAtualNum);
      if (isMesmaEtapa) return;
      etapasValidasCount++;
      const nomeEtapa = et.nome || `Etapa ${idx + 1}`;
      const rotulo = `${idx + 1}. ${nomeEtapa}${et.titulo ? ' — ' + et.titulo : ''}`;
      
      // Valor padronizado: usa o nome da fase ou fallback do índice/título
      const valorOpcao = String(et.nome || et.titulo || idx + 1).trim();
      const isSelected = selNorm !== '' && (
        String(et.nome || '').trim().toLowerCase() === selNorm ||
        String(et.titulo || '').trim().toLowerCase() === selNorm ||
        valorOpcao.toLowerCase() === selNorm
      );

      html += `<option value="${this.ctrl.escapeAttrJs(valorOpcao)}" ${isSelected ? 'selected' : ''}>${this.ctrl.escapeHtml(rotulo)}</option>`;
    });

    if (etapasValidasCount === 0) {
      selectEl.innerHTML = '<option value="">Nenhuma outra etapa disponível nesta demanda</option>';
    } else {
      selectEl.innerHTML = html;
      if (nomeSelecionado) {
        selectEl.value = nomeSelecionado;
      }
    }
  }

  aoMudarTipoDependenciaModalRapida(tipo) {
    const box = document.getElementById('boxCamposVinculoDependencia');
    if (!box) return;
    const tipoLimpo = String(tipo || '').trim();
    if (tipoLimpo !== '') {
      box.classList.remove('hidden');
      box.classList.add('flex');
      const selAtiv = document.getElementById('editEtapaDepAtividadeId');
      const selEtapa = document.getElementById('editEtapaDepEtapaNome');
      const ativId = document.getElementById('editEtapaAtividadeId')?.value || '';
      
      if (selAtiv) {
        const valAtual = selAtiv.value || ativId;
        this.popularSelectAtividadesDependencia(selAtiv, ativId, valAtual);
        this.popularSelectEtapasDependencia(selEtapa, selAtiv.value || valAtual, document.getElementById('editEtapaIndex')?.value, '');
      }
    } else {
      box.classList.add('hidden');
      box.classList.remove('flex');
      const selAtiv = document.getElementById('editEtapaDepAtividadeId');
      const selEtapa = document.getElementById('editEtapaDepEtapaNome');
      if (selAtiv) selAtiv.value = '';
      if (selEtapa) selEtapa.innerHTML = '';
    }
  }

  aoMudarAtividadeDependenciaModalRapida(atividadeAlvoId) {
    const selEtapa = document.getElementById('editEtapaDepEtapaNome');
    const idxCampo = document.getElementById('editEtapaIndex')?.value;
    const etapaIndex = parseInt(idxCampo, 10);
    this.popularSelectEtapasDependencia(selEtapa, atividadeAlvoId, isNaN(etapaIndex) ? -1 : etapaIndex, '');
  }

  // ================= ABERTURA E SALVAMENTO DA ETAPA INDIVIDUAL =================

  abrirModalEdicaoEtapaIndividual(atividadeId, etapaIndex) {
    const idBusca = String(atividadeId || '').trim();
    const item = (this.ctrl.bancoDados || []).find(x => String(x.id).trim() === idBusca);
    if (!item) {
      console.error(`Atividade #${idBusca} não encontrada.`);
      return;
    }

    const etapas = (item.etapasCiclo && Array.isArray(item.etapasCiclo)) ? item.etapasCiclo : [];
    const idx = parseInt(etapaIndex, 10);
    const etapa = etapas[idx];
    if (!etapa) {
      console.error(`Etapa índice ${idx} não encontrada na atividade #${idBusca}.`);
      return;
    }

    // Preenche IDs de controle
    this.ctrl._setValue('editEtapaAtividadeId', idBusca);
    this.ctrl._setValue('editEtapaIndex', String(idx));
    
    // Título e Subtítulo
    const lblSub = document.getElementById('subtituloEdicaoEtapaModal');
    if (lblSub) lblSub.innerText = `Demanda #${item.id} — ${item.titulo || ''}`;
    this.ctrl._setValue('editEtapaTitulo', etapa.titulo || '');
    this.ctrl._setValue('editEtapaResponsavel', etapa.responsavel || item.responsavel || '');

    // Popular opções de fases/nomes
    const selNome = document.getElementById('editEtapaNome');
    if (selNome) {
    const fasesConfig = (this.ctrl.configuracoes.etapas || []).map(e => typeof e === 'string' ? e : e.nome);
    const selSubetapa = document.getElementById('editEtapaSubetapa');
      if (selSubetapa) {
        selSubetapa.innerHTML = this._gerarOpcoesSubetapas(etapa.subetapa || '');
      }
      const todasFases = [...new Set([...fasesConfig, etapa.nome].filter(Boolean))];
      selNome.innerHTML = todasFases.map(fase =>
        `<option value="${this.ctrl.escapeHtml(fase)}" ${String(fase).toLowerCase() === String(etapa.nome || '').toLowerCase() ? 'selected' : ''}>${this.ctrl.escapeHtml(fase)}</option>`
      ).join('');
    }

    // Prioridade da Etapa
    const selPrio = document.getElementById('editEtapaPrioridade');
    if (selPrio) selPrio.value = etapa.prioridade || '';

    // Dependências (Predecessora / Antecessora)
    const depTipo = etapa.dependenciaTipo || '';
    const depAtivId = etapa.dependenciaAtividadeId || '';
    const depEtapaNome = etapa.dependenciaEtapaNome || '';
    
    this.ctrl._setValue('editEtapaDependenciaTipo', depTipo);
    const boxDep = document.getElementById('boxCamposVinculoDependencia');
    const selDepAtiv = document.getElementById('editEtapaDepAtividadeId');
    const selDepEtapa = document.getElementById('editEtapaDepEtapaNome');
    if (depTipo) {
      boxDep?.classList.remove('hidden');
      boxDep?.classList.add('flex');
      const ativAlvoFinal = depAtivId || idBusca;
      if (selDepAtiv) {
        this.popularSelectAtividadesDependencia(selDepAtiv, idBusca, ativAlvoFinal);
      }
      if (selDepEtapa) {
        this.popularSelectEtapasDependencia(selDepEtapa, ativAlvoFinal, idx, depEtapaNome);
      }
    } else {
      boxDep?.classList.add('hidden');
      boxDep?.classList.remove('flex');
      if (selDepAtiv) selDepAtiv.innerHTML = '';
      if (selDepEtapa) selDepEtapa.innerHTML = '';
    }

    // Datas
    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;
    this.ctrl._setValue('editEtapaDataInicio', normalizarData(etapa.dataInicio || ''));
    this.ctrl._setValue('editEtapaDataProgramada', normalizarData(etapa.dataProgramada || ''));
    this.ctrl._setValue('editEtapaDataReplanejada', normalizarData(etapa.dataReplanejada || ''));
    this.ctrl._setValue('editEtapaDataEntrega', normalizarData(etapa.dataEntrega || ''));

    // Checkbox de Conclusão
    const chkConcluida = document.getElementById('editEtapaConcluida');
    const isConcluida = Boolean(etapa.concluida || (etapa.dataEntrega && String(etapa.dataEntrega).trim() !== ''));
    if (chkConcluida) chkConcluida.checked = isConcluida;

    this.ctrl._setValue('editEtapaObs', etapa.obs || '');

    // Exibe a modal (garante remoção da classe hidden)
    const modal = document.getElementById('modalEdicaoEtapaIndividual');
    if (modal) {
      modal.classList.remove('hidden');
    } else {
      console.error('Elemento #modalEdicaoEtapaIndividual não foi localizado no HTML.');
    }
    
    document.getElementById('editEtapaTitulo')?.focus();
  }

  async salvarEdicaoEtapaIndividual(event) {
    event.preventDefault();
    const atividadeId = document.getElementById('editEtapaAtividadeId')?.value.trim();
    const etapaIndex = parseInt(document.getElementById('editEtapaIndex')?.value, 10);

    const idBusca = window.DataUtils ? window.DataUtils.normalizarId(atividadeId) : atividadeId;
    const item = this.ctrl.bancoDados.find(x => (window.DataUtils ? window.DataUtils.normalizarId(x.id) : String(x.id).trim()) === idBusca);
    if (!item || isNaN(etapaIndex) || !item.etapasCiclo || !item.etapasCiclo[etapaIndex]) {
      this.ctrl.exibirToast('Não foi possível identificar a etapa para atualização.', 'erro');
      return;
    }

    const titulo = document.getElementById('editEtapaTitulo')?.value.trim();
    const nome = document.getElementById('editEtapaNome')?.value.trim();
    const prioridade = document.getElementById('editEtapaPrioridade')?.value;
    const responsavel = document.getElementById('editEtapaResponsavel')?.value.trim();
    const subetapa = (document.getElementById('editEtapaSubetapa')?.value || '').trim();

    // Captura dos dados de dependência
    const dependenciaTipo = document.getElementById('editEtapaDependenciaTipo')?.value || '';
    const dependenciaAtividadeId = dependenciaTipo ? (document.getElementById('editEtapaDepAtividadeId')?.value || '').trim() : '';
    const dependenciaEtapaNome = dependenciaTipo ? (document.getElementById('editEtapaDepEtapaNome')?.value || '').trim() : '';

    const normalizarData = (val) => window.DataUtils ? window.DataUtils.normalizarDataFimMes(val, '') : val;
    const dataInicio = normalizarData(document.getElementById('editEtapaDataInicio')?.value || '');
    const dataProgramada = normalizarData(document.getElementById('editEtapaDataProgramada')?.value || '');
    const dataReplanejada = normalizarData(document.getElementById('editEtapaDataReplanejada')?.value || '');
    const dataEntrega = normalizarData(document.getElementById('editEtapaDataEntrega')?.value || '');
    const concluida = Boolean(document.getElementById('editEtapaConcluida')?.checked || dataEntrega);
    const obs = document.getElementById('editEtapaObs')?.value.trim() || '';

    // Atualiza a etapa com as dependências
    item.etapasCiclo[etapaIndex] = {
      ...item.etapasCiclo[etapaIndex],
      titulo,
      nome,
      subetapa,
      prioridade,
      responsavel,
      dependenciaTipo,
      dependenciaAtividadeId,
      dependenciaEtapaNome,
      dataInicio,
      dataProgramada,
      dataReplanejada,
      dataEntrega,
      concluida,
      obs
    };

    const etapaAtivaAtual = item.etapasCiclo.find(e => !e.concluida && !(e.dataEntrega && String(e.dataEntrega).trim() !== '')) || item.etapasCiclo[item.etapasCiclo.length - 1];
    if (etapaAtivaAtual) {
      item.etapaDataInicio = etapaAtivaAtual.dataInicio || '';
      item.etapaInicio = etapaAtivaAtual.dataProgramada || '';
      item.etapaReplanejada = etapaAtivaAtual.dataReplanejada || '';
      item.etapaFim = etapaAtivaAtual.dataEntrega || '';
    }

    // Recalcula o progresso e etapa ativa da atividade principal
    this.ctrl.recalcularProgressoItem(item);

    const todasConcluidas = item.etapasCiclo.every(e => Boolean(e.concluida || (e.dataEntrega && String(e.dataEntrega).trim() !== '')));
    if (todasConcluidas && this.ctrl.normalizarStatus(item.status) !== 'Concluído') {
      item.status = 'Concluído';
      item.progresso = 100;
    } else if (!todasConcluidas && this.ctrl.normalizarStatus(item.status) === 'Concluído') {
      item.status = 'Em Andamento';
    }

    this.fecharModalEdicaoEtapaIndividual();
    this.ctrl.aplicarFiltros(false);
    this.ctrl.atualizarPainelExecutivo();
    this.ctrl.renderizarRoadmap();
    this.ctrl.exibirToast(`Etapa "${nome}" atualizada com sucesso!`, 'sucesso');

    if (this.detalheItemAtual && String(this.detalheItemAtual.id).trim() === String(item.id).trim()) {
      this.etapasDetalhesOriginais = JSON.parse(JSON.stringify(item.etapasCiclo));
      this.renderizarEtapasDetalheModal();
    }

    await this.ctrl.salvarAtividadeCloud(item.id, { atualizarContador: false });
    }

  filtrarEtapasDetalheModal() {
    this.renderizarEtapasDetalheModal();
  }

  limparFiltrosEtapasDetalhe() {
    const inputBusca = document.getElementById('filtroBuscaEtapaDetalhes');
    const selPrio = document.getElementById('filtroPrioridadeEtapaDetalhes');
    const selFase = document.getElementById('filtroFaseEtapaDetalhes') || document.getElementById('filtroStatusEtapaDetalhes');
    if (inputBusca) inputBusca.value = '';
    if (selPrio) selPrio.value = '';
    if (selFase) selFase.value = '';
    this.renderizarEtapasDetalheModal();
  }

  renderizarEtapasDetalheModal() {
    if (!this.etapasDetalhesOriginais || !this.detalheItemAtual) return;
    const termo = (document.getElementById('filtroBuscaEtapaDetalhes')?.value || '').toLowerCase().trim();
    const filtroPrio = (document.getElementById('filtroPrioridadeEtapaDetalhes')?.value || '').trim();
    const filtroFase = (document.getElementById('filtroFaseEtapaDetalhes')?.value || document.getElementById('filtroStatusEtapaDetalhes')?.value || '').trim().toLowerCase();
    const temFiltroAtivo = Boolean(termo || filtroPrio || filtroFase);
    const btnLimpar = document.getElementById('btnLimparFiltrosEtapaDetalhes');
    if (btnLimpar) {
      btnLimpar.classList.toggle('hidden', !temFiltroAtivo);
      btnLimpar.classList.toggle('inline-flex', temFiltroAtivo);
    }

    const etapasFiltradas = this.etapasDetalhesOriginais.filter((etapa) => {
      const prioridadeEtapa = String(etapa.prioridade || '').trim();
      const nomeEtapa = String(etapa.nome || '').trim().toLowerCase();
      if (filtroFase && nomeEtapa !== filtroFase) return false;
      if (filtroPrio) {
        if (filtroPrio === 'CRITICAS') {
          const isCritica = prioridadeEtapa.includes('P0') || prioridadeEtapa.includes('P1');
          if (!isCritica) return false;
        } else if (filtroPrio === 'SEM_PRIORIDADE') {
          if (prioridadeEtapa !== '') return false;
        } else {
          const codigoPrio = filtroPrio.split(' ')[0];
          if (!prioridadeEtapa.includes(codigoPrio) && prioridadeEtapa.toLowerCase() !== filtroPrio.toLowerCase()) {
            return false;
          }
        }
      }
      if (termo) {
        const nomeStr = String(etapa.nome || '').toLowerCase();
        const tituloStr = String(etapa.titulo || '').toLowerCase();
        const obsStr = String(etapa.obs || '').toLowerCase();
        const prioStr = prioridadeEtapa.toLowerCase();
        const bateu = nomeStr.includes(termo) || tituloStr.includes(termo) || obsStr.includes(termo) || prioStr.includes(termo);
        if (!bateu) return false;
      }
      return true;
    });

    const totalOriginais = this.etapasDetalhesOriginais.length;
    const criticasOriginais = this.etapasDetalhesOriginais.filter(e => e.prioridade && (e.prioridade.includes('P0') || e.prioridade.includes('P1'))).length;
    const badgeEl = document.getElementById('detalheTotalEtapasBadge');
    if (badgeEl) {
      if (temFiltroAtivo) {
        const criticasFiltradas = etapasFiltradas.filter(e => e.prioridade && (e.prioridade.includes('P0') || e.prioridade.includes('P1'))).length;
        badgeEl.innerHTML = `${etapasFiltradas.length} de ${totalOriginais} etapas` + (criticasFiltradas > 0 ? ` <span class="text-rose-600 font-bold">(${criticasFiltradas} críticas)</span>` : '');
      } else {
        badgeEl.innerHTML = `${totalOriginais} ${totalOriginais === 1 ? 'etapa' : 'etapas'}` + (criticasOriginais > 0 ? ` <span class="text-rose-600 font-bold">(${criticasOriginais} críticas)</span>` : '');
      }
    }

    const containerLista = document.getElementById('detalhesEtapasListaContainer')
      || document.getElementById('containerDetalhesEtapas')
      || document.getElementById('detalheEtapasLista');
    if (!containerLista) return;

    if (etapasFiltradas.length === 0) {
      containerLista.innerHTML = `
        <div class="py-8 flex flex-col items-center justify-center text-center space-y-2 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center text-sm shadow-2xs">
            <i class="fa-solid fa-filter-circle-xmark"></i>
          </div>
          <div>
            <h5 class="text-xs font-semibold text-slate-800">Nenhuma etapa encontrada</h5>
            <p class="text-[11px] text-slate-500 max-w-xs mt-0.5">Nenhuma etapa corresponde à fase e prioridade selecionadas.</p>
          </div>
          <button
            type="button"
            onclick="app.limparFiltrosEtapasDetalhe()"
            class="px-2.5 py-1 text-xs text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg font-semibold transition active:scale-95 shadow-2xs"
          >
            <i class="fa-solid fa-rotate-left text-[10px] mr-1"></i> Limpar filtros das etapas
          </button>
        </div>
      `;
      return;
    }

    const htmlEtapas = etapasFiltradas.map((etapa) => {
      const idxReal = this.etapasDetalhesOriginais.indexOf(etapa);
      const numeroExibicao = idxReal !== -1 ? idxReal + 1 : 1;
      const peso = this.ctrl.obterPesoDaEtapa(etapa.nome);
      const estiloEtapa = this.ctrl.obterEstiloEtapa(etapa.nome);
      const isConcluida = Boolean(etapa.concluida || (etapa.dataEntrega && String(etapa.dataEntrega).trim() !== ''));
      const temReplanejada = Boolean(etapa.dataReplanejada && String(etapa.dataReplanejada).trim() !== '');
      const isReplanejadaAtraso = !isConcluida && temReplanejada;
      const temTitulo = Boolean(etapa.titulo && String(etapa.titulo).trim() !== '');
      const prioridadeEtapa = etapa.prioridade || '';
      const isCritica = prioridadeEtapa.includes('P0') || prioridadeEtapa.includes('P1');
      const prioridadeBadgeEtapa = prioridadeEtapa
        ? this.ctrl.gerarBadgePrioridade(prioridadeEtapa)
        : '<span class="inline-flex items-center gap-1 bg-slate-100 text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-normal whitespace-nowrap"><span class="w-1.5 h-1.5 rounded-full bg-slate-300"></span>Sem prioridade</span>';
      const statusBadge = isConcluida
        ? '<span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0"><i class="fa-solid fa-check text-[8px]"></i> Concluída</span>'
        : (isReplanejadaAtraso
          ? '<span class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0" title="Etapa replanejada consta como atraso"><i class="fa-solid fa-clock-rotate-left text-[8px]"></i> Replanejada (Atraso)</span>'
          : '<span class="text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Pendente</span>');
      const tagCritica = isCritica
        ? '<span class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>Etapa Crítica</span>'
        : '';
      const obsFormatada = (etapa.obs && etapa.obs.trim())
        ? `<div class="bg-white/90 border border-slate-200/70 rounded-lg p-2.5 text-[11px] mt-2">
             <span class="font-semibold text-slate-500 text-[10px] uppercase tracking-wider block mb-1">Observações da etapa:</span>
             <div class="text-slate-700 leading-relaxed whitespace-pre-line break-words">${this.ctrl.escapeHtml(etapa.obs.trim())}</div>
           </div>`
        : '';
      const dataInicioStr = etapa.dataInicio ? this.ctrl.formatarDataBR(etapa.dataInicio) : '--';
      const dataProgStr = etapa.dataProgramada ? this.ctrl.formatarDataBR(etapa.dataProgramada) : '--';
      const dataReplanStr = temReplanejada ? this.ctrl.formatarDataBR(etapa.dataReplanejada) : '--';
      const dataEntregaStr = etapa.dataEntrega ? this.ctrl.formatarDataBR(etapa.dataEntrega) : (isConcluida ? 'Concluída' : '--');
      const cardClasses = (isCritica || isReplanejadaAtraso)
        ? 'border-rose-300/80 bg-rose-50/20 ring-1 ring-rose-200/60'
        : (isConcluida ? 'border-emerald-200/90 bg-emerald-50/20' : 'border-slate-200 bg-slate-50/60');
      const numeroClasses = (isCritica || isReplanejadaAtraso)
        ? 'bg-rose-600 text-white'
        : (isConcluida ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white');

      return `
        <div class="border ${cardClasses} rounded-xl p-3 space-y-2 transition shadow-2xs">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100/80 pb-2">
            <div class="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
              <span class="w-5 h-5 rounded-md ${numeroClasses} text-[10px] font-bold flex items-center justify-center shrink-0">
                ${numeroExibicao}
              </span>
              <span class="px-2 py-0.5 rounded font-semibold text-[10px] border ${estiloEtapa} whitespace-nowrap shrink-0">
                ${this.ctrl.escapeHtml(etapa.nome)} (${peso}%)
              </span>
              ${prioridadeBadgeEtapa}
              ${tagCritica}
              ${temTitulo ? `<span class="font-semibold text-slate-900 text-xs truncate max-w-xs" title="${this.ctrl.escapeHtml(etapa.titulo)}">${this.ctrl.escapeHtml(etapa.titulo)}</span>` : ''}
            </div>
            <div class="shrink-0 flex items-center gap-1.5">
              ${statusBadge}
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-0.5 text-xs">
            <div class="bg-white/80 p-2 rounded-lg border border-slate-200/60">
              <div class="text-[10px] text-slate-400 font-medium mb-0.5">Responsável</div>
              <div class="text-xs font-semibold text-slate-800 truncate">${this.ctrl.escapeHtml(etapa.responsavel || '--')}</div>
            </div>
            <div class="bg-white/80 p-2 rounded-lg border border-slate-200/60">
              <div class="text-[10px] text-slate-400 font-medium mb-0.5">Data Início</div>
              <div class="font-mono text-xs font-semibold text-slate-800">${dataInicioStr}</div>
            </div>
            <div class="bg-white/80 p-2 rounded-lg border border-slate-200/60">
              <div class="text-[10px] text-slate-400 font-medium mb-0.5">Data Programada</div>
              <div class="font-mono text-xs font-semibold text-slate-800">${dataProgStr}</div>
            </div>
            <div class="${temReplanejada ? 'bg-rose-50/70 border-rose-200/90' : 'bg-white/80 border-slate-200/60'} p-2 rounded-lg border">
              <div class="text-[10px] ${temReplanejada ? 'text-rose-600 font-semibold' : 'text-slate-400 font-medium'} mb-0.5">Dt Replanejada</div>
              <div class="font-mono text-xs font-semibold ${temReplanejada ? 'text-rose-700' : 'text-slate-400'}">${dataReplanStr}</div>
            </div>
            <div class="bg-white/80 p-2 rounded-lg border border-slate-200/60">
              <div class="text-[10px] text-slate-400 font-medium mb-0.5">Data de Entrega</div>
              <div class="font-mono text-xs font-semibold ${isConcluida ? 'text-emerald-700' : 'text-slate-800'}">${dataEntregaStr}</div>
            </div>
          </div>
          ${obsFormatada}
        </div>
      `;
    }).join('');
    containerLista.innerHTML = htmlEtapas;
  }
}

window.DetalhesModalComponent = DetalhesModalComponent;