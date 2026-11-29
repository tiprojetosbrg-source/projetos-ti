// js/main.js
const app = new window.AppController();
window.app = app;

const DROPDOWNS_GLOBAIS = [
  { dropdownId: 'dropdownHorizonteAnos', toggleId: 'btnToggleHorizonteDropdown', fechar: () => app.fecharHorizonteDropdown() },
  { dropdownId: 'dropdownPrioridadeRoadmap', toggleId: 'btnTogglePrioridadeRoadmapDropdown', fechar: () => app.fecharPrioridadeRoadmapDropdown() },
  { dropdownId: 'dropdownStatusRapidoExec', toggleId: 'btnToggleStatusRapidoExec', fechar: () => document.getElementById('dropdownStatusRapidoExec')?.classList.add('hidden') }
];

const MODAIS_ORDEM_ESCAPE = [
  { id: 'popupSeletorMesAno', fechar: () => app.fecharPopupMesAno() },
  { id: 'modalEdicaoEtapaIndividual', fechar: () => app.fecharModalEdicaoEtapaIndividual() },
  { id: 'modalConfirmacaoExclusao', fechar: () => app.fecharModalExclusao() },
  { id: 'modalFormulario', fechar: () => app.fecharModalForm() },
  { id: 'modalDetalhesId', fechar: () => app.fecharModalDetalhesId() },
  { id: 'modalFiltrosTabela', fechar: () => app.tabelaComponent?.fecharModalFiltros() },
  { id: 'modalColunasReport', fechar: () => app.fecharModalConfigColunasReport() },
  { id: 'modalAtualizacaoMassa', fechar: () => app.atualizacaoMassaComponent?.fecharModal() },
  { id: 'modalRelatorioAtrasos', fechar: () => app.fecharModalRelatorioAtrasos() },
  { id: 'modalVisaoExecutiva', fechar: () => app.fecharModalVisaoExecutiva() },
  { id: 'modalConfiguracoes', fechar: () => app.fecharModalConfiguracoes() },
  { id: 'modalPreviewExcel', fechar: () => app.fecharModalPreviewExcel() }
];

function estaVisivel(id) {
  const el = document.getElementById(id);
  return Boolean(el && !el.classList.contains('hidden'));
}

window.addEventListener('DOMContentLoaded', () => {
  app.init();
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;

  // 1. Fecha dropdowns abertos
  DROPDOWNS_GLOBAIS.forEach(({ dropdownId, fechar }) => {
    if (estaVisivel(dropdownId)) fechar();
  });

  // 2. Fecha apenas a modal/popup visível mais ao topo (evita fechar tudo em cascata)
  const modalTopo = MODAIS_ORDEM_ESCAPE.find(({ id }) => estaVisivel(id));
  if (modalTopo) {
    modalTopo.fechar();
  }
});

window.addEventListener('click', (e) => {
  const target = e.target;

  // Fecha dropdowns ao clicar fora
  DROPDOWNS_GLOBAIS.forEach(({ dropdownId, toggleId, fechar }) => {
    const dropdown = document.getElementById(dropdownId);
    const btnToggle = document.getElementById(toggleId);
    if (dropdown && !dropdown.classList.contains('hidden')) {
      if (!dropdown.contains(target) && (!btnToggle || !btnToggle.contains(target))) {
        fechar();
      }
    }
  });

  // Fecha popup seletor de mês/ano ao clicar fora
  const popupPicker = document.getElementById('popupSeletorMesAno');
  if (popupPicker && !popupPicker.classList.contains('hidden')) {
    const clicouInputData = Boolean(
      target?.closest?.('#inputPrazoInicio, #inputPrazo, #inputConclusao')
    );
    if (!popupPicker.contains(target) && !clicouInputData) {
      app.fecharPopupMesAno();
    }
  }
});