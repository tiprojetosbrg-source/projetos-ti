// js/controllers/components/mesAnoPickerComponent.js
class MesAnoPickerComponent {
  constructor(controller) {
    this.ctrl = controller;
    this.pickerAtivoInputId = null;
    this.pickerAnoAtual = new Date().getFullYear();
    this.pickerMesAtual = String(new Date().getMonth() + 1).padStart(2, '0');
    this.mesesAbrev = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  }

  // ================= POPUP SELETOR DE MÊS/ANO =================
  abrirPopupMesAno(event, inputId) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const inputEl = document.getElementById(inputId);
    const popup = document.getElementById('popupSeletorMesAno');
    if (!inputEl || !popup) return;
    this.pickerAtivoInputId = inputId;
    const anosDisponiveis = this.ctrl.obterListaAnosDisponiveis();
    const val = inputEl.value;
    let anoAlvo, mesAlvo;
    if (val && val.includes('-')) {
      const [ano, mes] = val.split('-');
      anoAlvo = parseInt(ano, 10);
      mesAlvo = mes.padStart(2, '0');
    } else {
      const hoje = new Date();
      anoAlvo = hoje.getFullYear();
      mesAlvo = String(hoje.getMonth() + 1).padStart(2, '0');
    }
    if (!anosDisponiveis.includes(anoAlvo)) {
      anoAlvo = anosDisponiveis.reduce((maisProximo, atual) =>
        Math.abs(atual - anoAlvo) < Math.abs(maisProximo - anoAlvo) ? atual : maisProximo
      , anosDisponiveis[0]);
    }
    this.pickerAnoAtual = anoAlvo;
    this.pickerMesAtual = mesAlvo;
    this.popularSelectAnoPicker();
    this.atualizarGradeMesesPicker();
    const rect = inputEl.getBoundingClientRect();
    let top = rect.bottom + 4;
    let left = rect.left;
    if (left + 240 > window.innerWidth) left = Math.max(8, window.innerWidth - 245);
    if (top + 250 > window.innerHeight) top = Math.max(8, rect.top - 250);
    popup.style.top = `${top}px`;
    popup.style.left = `${left}px`;
    popup.classList.remove('hidden');
  }

  fecharPopupMesAno() {
    document.getElementById('popupSeletorMesAno')?.classList.add('hidden');
    this.pickerAtivoInputId = null;
  }

  popularSelectAnoPicker() {
    const anosDisponiveis = this.ctrl.obterListaAnosDisponiveis();
    const select = document.getElementById('pickerAnoSelect');
    if (select) {
      select.innerHTML = anosDisponiveis.map(ano =>
        `<option value="${ano}" ${ano === this.pickerAnoAtual ? 'selected' : ''}>${ano}</option>`
      ).join('');
    }
    const idxAtual = anosDisponiveis.indexOf(this.pickerAnoAtual);
    const btnPrev = document.getElementById('pickerAnoPrevBtn');
    const btnNext = document.getElementById('pickerAnoNextBtn');
    if (btnPrev) btnPrev.disabled = (idxAtual <= 0);
    if (btnNext) btnNext.disabled = (idxAtual === -1 || idxAtual >= anosDisponiveis.length - 1);
  }

  selecionarAnoPicker(anoStr) {
    this.pickerAnoAtual = parseInt(anoStr, 10);
    this.popularSelectAnoPicker();
    this.atualizarGradeMesesPicker();
  }

  alterarAnoPicker(delta) {
    const anosDisponiveis = this.ctrl.obterListaAnosDisponiveis();
    const idxAtual = anosDisponiveis.indexOf(this.pickerAnoAtual);
    const novoIdx = (idxAtual === -1 ? 0 : idxAtual) + delta;
    if (novoIdx < 0 || novoIdx >= anosDisponiveis.length) return;
    this.pickerAnoAtual = anosDisponiveis[novoIdx];
    this.popularSelectAnoPicker();
    this.atualizarGradeMesesPicker();
  }

  atualizarGradeMesesPicker() {
    const grade = document.getElementById('pickerGradeMeses');
    if (!grade) return;
    const inputEl = this.pickerAtivoInputId ? document.getElementById(this.pickerAtivoInputId) : null;
    let mesSelecionado = null;
    let anoSelecionado = null;
    if (inputEl && inputEl.value && inputEl.value.includes('-')) {
      const [ano, mes] = inputEl.value.split('-');
      anoSelecionado = parseInt(ano, 10);
      mesSelecionado = mes.padStart(2, '0');
    }
    grade.innerHTML = this.mesesAbrev.map((mesAbrev, idx) => {
      const numMesStr = String(idx + 1).padStart(2, '0');
      const isAtivo = (anoSelecionado === this.pickerAnoAtual && mesSelecionado === numMesStr);
      const classeBotao = isAtivo
        ? 'bg-[#0066ff] text-white font-medium border-2 border-black rounded shadow-xs py-1.5'
        : 'text-slate-800 hover:bg-slate-100 rounded py-1.5 font-normal transition';
      return `
        <button
          type="button"
          onclick="app.selecionarMesNoPicker('${numMesStr}')"
          class="${classeBotao} text-xs tracking-tight capitalize"
        >
          ${mesAbrev}
        </button>
      `;
    }).join('');
  }

  selecionarMesNoPicker(numMesStr) {
    if (!this.pickerAtivoInputId) return;
    const inputEl = document.getElementById(this.pickerAtivoInputId);
    if (inputEl) {
      inputEl.value = `${this.pickerAnoAtual}-${numMesStr}`;
      inputEl.dispatchEvent(new Event('change'));
    }
    this.fecharPopupMesAno();
  }

  limparMesAnoPicker() {
    if (!this.pickerAtivoInputId) return;
    const inputEl = document.getElementById(this.pickerAtivoInputId);
    if (inputEl) {
      inputEl.value = '';
      inputEl.dispatchEvent(new Event('change'));
    }
    this.fecharPopupMesAno();
  }

  selecionarEsteMesPicker() {
    const hoje = new Date();
    const anosDisponiveis = this.ctrl.obterListaAnosDisponiveis();
    let anoHoje = hoje.getFullYear();
    if (!anosDisponiveis.includes(anoHoje)) {
      anoHoje = anosDisponiveis.reduce((maisProximo, atual) =>
        Math.abs(atual - anoHoje) < Math.abs(maisProximo - anoHoje) ? atual : maisProximo
      , anosDisponiveis[0]);
    }
    this.pickerAnoAtual = anoHoje;
    const mesStr = String(hoje.getMonth() + 1).padStart(2, '0');
    this.selecionarMesNoPicker(mesStr);
  }
}

window.MesAnoPickerComponent = MesAnoPickerComponent;