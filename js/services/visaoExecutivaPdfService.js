// js/services/visaoExecutivaPdfService.js
const VisaoExecutivaPdfService = {
  // ================= VISUALIZAÇÃO E DOWNLOAD DA APRESENTAÇÃO =================
  abrirPreviaApresentacao() {
    const frentesAtivas = this.obterFrentesAtivasNaApresentacao();
    if (!frentesAtivas || frentesAtivas.length === 0) {
      this.ctrl.exibirToast('Selecione ao menos uma frente para exportar.', 'erro');
      return;
    }

    // Slide 1: Dados globais (sem filtro de status)
    // Slide 2: Respeita o filtro de status ativo
    const itensGlobais = this.obterItensSelecionados(true);
    const itensGantt = this.obterItensSelecionados(false);

    const tituloMacro = this.obterRotuloMacrosSelecionadas();
    const rotuloStatus = this.obterRotuloStatusSelecionados();

    const cicloAtual = this.ctrl?.configuracoes?.ciclo || 'Ciclo Ativo';

    // 1. Extração limpa do Slide 1
    const elSlide1Original = document.getElementById('slide1StatusReport');
    let slide1Html = '';
    if (elSlide1Original) {
      const clone1 = elSlide1Original.cloneNode(true);
      clone1.classList.remove('hidden');
      clone1.querySelectorAll('button, #formNovoRiscoExec, .btn-editar-bloco, .btn-incluir-risco').forEach(el => el.remove());
      clone1.querySelectorAll('.overflow-y-auto, .max-h-56, .max-h-64').forEach(el => {
        el.classList.remove('overflow-y-auto', 'max-h-56', 'max-h-64');
        el.style.maxHeight = 'none';
        el.style.overflow = 'visible';
      });
      slide1Html = clone1.innerHTML;
    }

    // 2. Extração limpa do Slide 2 (Gantt)
    const ganttHtml = this.gerarHtmlGantt(itensGantt);
    const tempGantt = document.createElement('div');
    tempGantt.innerHTML = ganttHtml;
    tempGantt.querySelectorAll('.gantt-selection-controls, .gantt-checkbox, .gantt-checkbox-col').forEach(el => el.remove());
    tempGantt.querySelectorAll('.gantt-row').forEach(row => {
      const id = row.getAttribute('data-id');
      if (id && !this.atividadesGanttSelecionadas.has(String(id))) {
        row.remove();
      }
    });

    // Remove prévia anterior se existir
    const modalExistente = document.getElementById('modalPreviaPdfFullscreen');
    if (modalExistente) modalExistente.remove();

    // 3. Cria a Modal de Pré-visualização com Controles
    const modalPrevia = document.createElement('div');
    modalPrevia.id = 'modalPreviaPdfFullscreen';
    modalPrevia.className = 'fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[99999] flex flex-col items-center justify-start overflow-y-auto p-4 sm:p-6';
    
    modalPrevia.innerHTML = `
      <!-- BARRA DE FERRAMENTAS FIXA NO TOPO DA PRÉVIA -->
      <div class="sticky top-0 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 w-full max-w-6xl mb-6 select-none">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs shadow-sm">
            <i class="fa-solid fa-file-pdf"></i>
          </div>
          <div>
            <h4 class="font-bold text-sm text-white flex items-center gap-2">
              <span>Prévia da Apresentação (2 Slides em Paisagem)</span>
              <span class="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">Pronto para PDF</span>
            </h4>
            <p class="text-[11px] text-slate-400">Verifique a diagramação abaixo antes de exportar</p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <!-- Opção 1: Salvar PDF do Navegador (100% Vetorial e Fiel) -->
          <button 
            type="button" 
            onclick="app.visaoExecutivaComponent.imprimirPrevia()"
            class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition flex items-center gap-2 shadow-md active:scale-95 cursor-pointer"
            title="Abre o assistente do navegador para Salvar em PDF com qualidade máxima"
          >
            <i class="fa-solid fa-print text-xs"></i>
            <span>Salvar como PDF / Imprimir</span>
          </button>

          <!-- Opção 2: Download Direto Automático -->
          <button 
            type="button" 
            onclick="app.visaoExecutivaComponent.executarDownloadDiretoPdf()"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition flex items-center gap-2 shadow-md active:scale-95 cursor-pointer"
            title="Download direto do arquivo .pdf"
          >
            <i class="fa-solid fa-download text-xs"></i>
            <span>Baixar Arquivo (.pdf)</span>
          </button>

          <!-- Botão Fechar Prévia -->
          <button 
            type="button" 
            onclick="document.getElementById('modalPreviaPdfFullscreen')?.remove()"
            class="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
            title="Fechar pré-visualização"
          >
            <i class="fa-solid fa-xmark text-sm"></i>
          </button>
        </div>
      </div>

      <!-- FOLHAS DOS SLIDES (ÁREA DE CAPTURA) -->
      <div id="areaCapturaPdfReal" class="w-full max-w-6xl space-y-8 pb-12">
        
        <!-- PÁGINA 1: SLIDE 1 -->
        <div class="pagina-slide-impressao bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8" style="min-height: 680px; box-sizing: border-box;">
          <div class="flex items-center justify-between border-b-2 border-slate-200 pb-3 mb-4">
            <div>
              <h2 class="text-lg font-bold text-slate-900">${this.ctrl.escapeHtml(tituloMacro)}</h2>
              <p class="text-xs text-slate-500">Slide 1: Síntese Executiva de Desempenho e Indicadores RAG</p>
            </div>
            <div class="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              Ciclo: ${this.ctrl.escapeHtml(cicloAtual)}
            </div>
          </div>
          <div>${slide1Html}</div>
        </div>

        <!-- PÁGINA 2: SLIDE 2 -->
        <div class="pagina-slide-impressao bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8" style="min-height: 680px; box-sizing: border-box;">
          <div class="flex items-center justify-between border-b-2 border-slate-200 pb-3 mb-4">
            <div>
              <h2 class="text-lg font-bold text-slate-900">${this.ctrl.escapeHtml(tituloMacro)}</h2>
              <p class="text-xs text-slate-500">Slide 2: Cronograma Executivo de Entregas (Gantt)</p>
            </div>
            <div class="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              Filtro Status: ${this.ctrl.escapeHtml(rotuloStatus)}
            </div>
          </div>
          <div>${tempGantt.innerHTML}</div>
        </div>

      </div>
    `;

    document.body.appendChild(modalPrevia);
    this.ctrl.exibirToast('Pré-visualização gerada! Escolha "Salvar como PDF" ou "Baixar".', 'sucesso');
  },

  // ================= SALVAR PDF VIA DIÁLOGO NATIVO DO NAVEGADOR =================
  imprimirPrevia() {
    const area = document.getElementById('areaCapturaPdfReal');
    if (!area) return;

    const printWin = window.open('', '_blank');
    if (!printWin) {
      this.ctrl.exibirToast('Permita pop-ups no navegador para emitir o PDF.', 'erro');
      return;
    }

    const titulo = this.obterRotuloMacrosSelecionadas() || 'Apresentacao_Executiva';

    printWin.document.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${titulo}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <style>
    @page { 
      size: landscape; 
      margin: 8mm; 
    }
    body { 
      background-color: #ffffff; 
      color: #0f172a; 
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      margin: 0;
      padding: 0;
    }
    .pagina-slide-impressao {
      page-break-after: always;
      break-after: page;
      margin-bottom: 24px;
      box-shadow: none !important;
      border: 1px solid #e2e8f0 !important;
    }
    .pagina-slide-impressao:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body class="p-2">
  <div style="max-width: 1120px; margin: 0 auto;">
    ${area.innerHTML}
  </div>
  <script>
    window.addEventListener('load', () => {
      setTimeout(() => {
        window.print();
      }, 350);
    });
  </script>
</body>
</html>`);
    printWin.document.close();
  },

  // ================= DOWNLOAD DIRETO VIA HTML2PDF SOBRE ELEMENTO VISÍVEL =================
  async executarDownloadDiretoPdf() {
    const area = document.getElementById('areaCapturaPdfReal');
    if (!area) return;

    this.ctrl.exibirToast('Compilando arquivo PDF direto...', 'info');

    const tituloMacro = this.obterSlugArquivoMacros();
    const dataHoje = window.DataUtils ? window.DataUtils.obterDataHojeISO() : new Date().toISOString().slice(0, 10);
    const nomeArquivo = `Apresentacao_Executiva_${tituloMacro}_${dataHoje}.pdf`;

    const opt = {
      margin: [6, 6, 6, 6],
      filename: nomeArquivo,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 1.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'landscape'
      },
      pagebreak: { mode: ['css', 'legacy'] }
    };

    try {
      await html2pdf().set(opt).from(area).save();
      this.ctrl.exibirToast('Arquivo PDF baixado com sucesso!', 'sucesso');
    } catch (e) {
      console.error('Erro no html2pdf direto:', e);
      this.ctrl.exibirToast('Utilize o botão "Salvar como PDF / Imprimir" caso seu navegador bloqueie a renderização.', 'info');
      this.imprimirPrevia();
    }
  }
};

window.VisaoExecutivaPdfService = VisaoExecutivaPdfService;