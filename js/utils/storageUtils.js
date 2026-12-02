// js/utils/storageUtils.js
const STORAGE_KEYS = {
  CONFIG_CACHE: 'brg_configuracoes_cache',
  RADAR_ORDEM: 'brg_radar_ordem_personalizada',
  FORM_RASCUNHO: 'brg_formulario_rascunho',
  COLS_MASTER: 'brg_report_cols_master',
  COLS_ETAPAS: 'brg_report_cols_etapas',
  COLS_SCHEMA_VERSION: 'brg_report_cols_schema_v',
  TABELA_LARGURAS: 'brg_tabela_colunas_larguras_v2',
  ROADMAP_LARGURA: 'brg_roadmap_coluna_largura',
  EXEC_ENTREGA: 'brg_visao_executiva_entrega_customizada',
  EXEC_PROXIMOS: 'brg_visao_executiva_proximos_passos_customizados',
  EXEC_ENTREGA_BULLETS: 'brg_visao_executiva_entrega_bullets_customizados',
  EXEC_PROXIMOS_BULLETS: 'brg_visao_executiva_proximos_bullets_customizados',
  EXEC_OVERVIEW: 'brg_visao_executiva_overview_customizado'
};

const StorageUtils = {
  KEYS: STORAGE_KEYS,

  getString(chave, fallback = null) {
    try {
      const valor = localStorage.getItem(chave);
      return valor !== null ? valor : fallback;
    } catch (e) {
      return fallback;
    }
  },

  setString(chave, valor) {
    try {
      if (valor === null || valor === undefined) {
        localStorage.removeItem(chave);
      } else {
        localStorage.setItem(chave, String(valor));
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  getJson(chave, fallback = null) {
    try {
      const salvo = localStorage.getItem(chave);
      return salvo ? JSON.parse(salvo) : fallback;
    } catch (e) {
      return fallback;
    }
  },

  setJson(chave, valor) {
    try {
      if (valor === null || valor === undefined) {
        localStorage.removeItem(chave);
      } else {
        localStorage.setItem(chave, JSON.stringify(valor));
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  remove(chave) {
    try {
      localStorage.removeItem(chave);
      return true;
    } catch (e) {
      return false;
    }
  },

  getSessionJson(chave, fallback = null) {
    try {
      const salvo = sessionStorage.getItem(chave);
      return salvo ? JSON.parse(salvo) : fallback;
    } catch (e) {
      return fallback;
    }
  },

  setSessionJson(chave, valor) {
    try {
      if (valor === null || valor === undefined) {
        sessionStorage.removeItem(chave);
      } else {
        sessionStorage.setItem(chave, JSON.stringify(valor));
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  removeSession(chave) {
    try {
      sessionStorage.removeItem(chave);
      return true;
    } catch (e) {
      return false;
    }
  }
};

window.STORAGE_KEYS = STORAGE_KEYS;
window.StorageUtils = StorageUtils;
