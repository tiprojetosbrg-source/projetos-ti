// js/services/firebaseService.js
class FirebaseService {
  constructor() {
    this.auth = window.firebaseAuth || null;
    this.db = window.firebaseDb || null;
    this.usuarioAtual = null;
    this.unsubscribeAtividades = null;
    this.unsubscribeConfiguracoes = null;
    this._pendingWrites = 0;
  }

  get isWriting() {
    return this._pendingWrites > 0;
  }

  estaDisponivel() {
    return Boolean(this.auth && this.db);
  }

  // --- Autenticação ---
  observarAutenticacao(callback) {
    if (!this.auth) return () => {};
    return this.auth.onAuthStateChanged((user) => {
      this.usuarioAtual = user || null;
      callback(this.usuarioAtual);
    });
  }

  async loginComEmailSenha(email, senha) {
    if (!this.auth) throw new Error('Firebase Auth não inicializado.');
    const cred = await this.auth.signInWithEmailAndPassword(email, senha);
    this.usuarioAtual = cred.user;
    return cred.user;
  }

  async logout() {
    this.pararListeners();
    if (!this.auth) return;
    await this.auth.signOut();
    this.usuarioAtual = null;
  }

  obterIdentificadorUsuario() {
    if (!this.usuarioAtual) return 'sistema';
    return this.usuarioAtual.email || this.usuarioAtual.uid || 'usuario';
  }

  // --- Listeners em Tempo Real (onSnapshot) ---
  iniciarListeners({ onAtividadesChange, onConfiguracoesChange, onErro }) {
    if (!this.db) return;
    this.pararListeners();

    this.unsubscribeAtividades = this.db.collection('atividades').onSnapshot(
      (snapshot) => {
        const lista = [];
        snapshot.forEach((doc) => {
          const data = doc.data() || {};
          lista.push({
            ...data,
            id: String(doc.id).trim()
          });
        });

        // Ordena numericamente pelo ID para consistência na UI
        lista.sort((a, b) => {
          const numA = parseInt(String(a.id).replace(/\D/g, ''), 10);
          const numB = parseInt(String(b.id).replace(/\D/g, ''), 10);
          if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
          return String(a.id).localeCompare(String(b.id));
        });

        if (typeof onAtividadesChange === 'function') {
          onAtividadesChange(lista, snapshot.metadata.hasPendingWrites);
        }
      },
      (err) => {
        console.error('Erro no listener de atividades:', err);
        if (typeof onErro === 'function') onErro(err);
      }
    );

    this.unsubscribeConfiguracoes = this.db.collection('configuracoes').doc('geral').onSnapshot(
      (docSnap) => {
        if (docSnap.exists && typeof onConfiguracoesChange === 'function') {
          onConfiguracoesChange(docSnap.data());
        }
      },
      (err) => {
        console.error('Erro no listener de configurações:', err);
        if (typeof onErro === 'function') onErro(err);
      }
    );
  }

  pararListeners() {
    if (this.unsubscribeAtividades) {
      this.unsubscribeAtividades();
      this.unsubscribeAtividades = null;
    }
    if (this.unsubscribeConfiguracoes) {
      this.unsubscribeConfiguracoes();
      this.unsubscribeConfiguracoes = null;
    }
  }

  // --- Geração Atômica de ID Sequencial ---
  async gerarProximoIdAtomico(idsExistentesEmMemoria = []) {
    if (!this.db) {
      const nums = idsExistentesEmMemoria
        .map(id => parseInt(String(id).replace(/\D/g, ''), 10))
        .filter(n => !isNaN(n));
      return nums.length === 0 ? '101' : String(Math.max(...nums) + 1);
    }

    const counterRef = this.db.collection('counters').doc('atividades');
    const maxLocal = idsExistentesEmMemoria
      .map(id => parseInt(String(id).replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n))
      .reduce((acc, cur) => Math.max(acc, cur), 100);

    const proximoId = await this.db.runTransaction(async (transaction) => {
      const snap = await transaction.get(counterRef);
      const ultimoBanco = snap.exists ? (Number(snap.data().ultimoId) || 100) : 100;
      let candidato = Math.max(ultimoBanco, maxLocal) + 1;

      // Garante que o ID gerado não colida com nenhum documento já existente em 'atividades'
      for (let tentativas = 0; tentativas < 20; tentativas++) {
        const docExistente = await transaction.get(this.db.collection('atividades').doc(String(candidato)));
        if (!docExistente.exists) break;
        candidato++;
      }

      transaction.set(counterRef, {
        ultimoId: candidato,
        atualizadoEm: Date.now(),
        atualizadoPor: this.obterIdentificadorUsuario()
      }, { merge: true });
      return String(candidato);
    });

    return proximoId;
  }

  _validarIntegridadeGravacao(docId, existingSnap, payload, { apenasCriar = false, permitirConversaoTipo = false } = {}) {
    if (!existingSnap || !existingSnap.exists) return;

    if (apenasCriar) {
      const err = new Error(`Já existe um registro salvo com o ID #${docId}. A gravação foi bloqueada para não sobrescrever dados existentes.`);
      err.code = 'ID_JA_EXISTE';
      throw err;
    }

    if (permitirConversaoTipo) return;

    const atual = existingSnap.data() || {};
    const tipoAtual = String(atual.tipo || '').toLowerCase().startsWith('pend') ? 'Pendência' : 'Projeto';
    const tipoNovo = String(payload.tipo || '').toLowerCase().startsWith('pend') ? 'Pendência' : 'Projeto';
    const possuiEtapasAtuais = Array.isArray(atual.etapasCiclo) && atual.etapasCiclo.length > 0;

    if (tipoNovo === 'Pendência' && (tipoAtual !== 'Pendência' || possuiEtapasAtuais)) {
      const err = new Error(
        `Operação bloqueada: não é permitido sobrescrever o Projeto #${docId} (${atual.etapasCiclo?.length || 0} etapas) ao salvar uma Pendência. Crie uma nova Pendência independente.`
      );
      err.code = 'BLOQUEIO_INTEGRIDADE';
      throw err;
    }

    if (tipoAtual === 'Pendência' && tipoNovo === 'Projeto') {
      const err = new Error(
        `Operação bloqueada: não é permitido converter a Pendência #${docId} em Projeto diretamente.`
      );
      err.code = 'BLOQUEIO_INTEGRIDADE';
      throw err;
    }
  }

  // --- Operações CRUD Granulares ---
  async salvarAtividade(item, etapasConfig = [], opcoes = {}) {
    if (!this.db) throw new Error('Firestore não inicializado.');
    const {
      atualizarContador = false,
      apenasCriar = false,
      permitirConversaoTipo = false
    } = opcoes;
    this._pendingWrites++;

    try {
      const sanitizado = window.DataUtils
        ? window.DataUtils.sanitizarAtividade(item, etapasConfig)
        : { ...item };

      const docId = String(sanitizado.id).trim();
      if (!docId) throw new Error('ID da atividade inválido.');

      const payload = {
        ...sanitizado,
        id: docId,
        _updatedAt: Date.now(),
        atualizadoPor: this.obterIdentificadorUsuario()
      };

      const docRef = this.db.collection('atividades').doc(docId);
      const numId = parseInt(docId.replace(/\D/g, ''), 10);
      const deveAtualizarContador = Boolean(atualizarContador && !isNaN(numId));
      const counterRef = this.db.collection('counters').doc('atividades');

      try {
        await this.db.runTransaction(async (tx) => {
          const existingSnap = await tx.get(docRef);
          const counterSnap = deveAtualizarContador ? await tx.get(counterRef) : null;

          this._validarIntegridadeGravacao(docId, existingSnap, payload, {
            apenasCriar,
            permitirConversaoTipo
          });

          tx.set(docRef, payload, { merge: true });

          if (deveAtualizarContador) {
            const atual = counterSnap && counterSnap.exists ? (Number(counterSnap.data().ultimoId) || 100) : 100;
            if (numId > atual) {
              tx.set(counterRef, { ultimoId: numId }, { merge: true });
            }
          }
        });
      } catch (txErr) {
        // Erros de integridade ou colisão de ID nunca devem cair em fallback
        if (txErr && (txErr.code === 'BLOQUEIO_INTEGRIDADE' || txErr.code === 'ID_JA_EXISTE')) {
          throw txErr;
        }
        // Somente em indisponibilidade offline, valida contra o cache local antes de enfileirar escrita
        if (txErr && txErr.code === 'unavailable') {
          let cachedSnap = null;
          try {
            cachedSnap = await docRef.get({ source: 'cache' });
          } catch (_) {
            cachedSnap = null;
          }
          this._validarIntegridadeGravacao(docId, cachedSnap, payload, {
            apenasCriar,
            permitirConversaoTipo
          });
          await docRef.set(payload, { merge: true });
        } else {
          throw txErr;
        }
      }

      return payload;
    } finally {
      this._pendingWrites = Math.max(0, this._pendingWrites - 1);
    }
  }

  async excluirAtividade(id) {
    if (!this.db) throw new Error('Firestore não inicializado.');
    this._pendingWrites++;
    try {
      const docId = String(id).trim();
      await this.db.collection('atividades').doc(docId).delete();
      return true;
    } finally {
      this._pendingWrites = Math.max(0, this._pendingWrites - 1);
    }
  }

  async salvarConfiguracoes(configs) {
    if (!this.db) throw new Error('Firestore não inicializado.');
    this._pendingWrites++;
    try {
      const payload = {
        ...configs,
        _updatedAt: Date.now(),
        atualizadoPor: this.obterIdentificadorUsuario()
      };
      await this.db.collection('configuracoes').doc('geral').set(payload);
      return payload;
    } finally {
      this._pendingWrites = Math.max(0, this._pendingWrites - 1);
    }
  }

  /**
   * Grava múltiplas atividades usando writeBatch (até 450 docs por lote).
   */
  async salvarLoteAtividades(listaAtividades, etapasConfig = [], opcoes = {}) {
    if (!this.db) throw new Error('Firestore não inicializado.');
    if (!Array.isArray(listaAtividades) || listaAtividades.length === 0) return true;

    const { atualizarContador = false } = opcoes;
    this._pendingWrites++;

    try {
      const etapasCfg = Array.isArray(etapasConfig) && etapasConfig.length > 0
        ? etapasConfig
        : (window.configuracoesPadrao?.etapas || []);
      const usuario = this.obterIdentificadorUsuario();
      const agora = Date.now();
      let maiorId = 100;

      // Firestore permite até 500 operações por batch
      const tamanhoLote = 450;
      for (let i = 0; i < listaAtividades.length; i += tamanhoLote) {
        const fatia = listaAtividades.slice(i, i + tamanhoLote);
        const batch = this.db.batch();

        fatia.forEach((raw) => {
          const sanitizado = window.DataUtils
            ? window.DataUtils.sanitizarAtividade(raw, etapasCfg)
            : { ...raw };
          const docId = String(sanitizado.id).trim();
          if (!docId) return;

          const numId = parseInt(docId.replace(/\D/g, ''), 10);
          if (!isNaN(numId) && numId > maiorId) maiorId = numId;

          const ref = this.db.collection('atividades').doc(docId);
          batch.set(ref, {
            ...sanitizado,
            id: docId,
            _updatedAt: agora,
            atualizadoPor: usuario
          }, { merge: true });
        });

        await batch.commit();
      }

      if (atualizarContador) {
        const counterRef = this.db.collection('counters').doc('atividades');
        await this.db.runTransaction(async (tx) => {
          const snap = await tx.get(counterRef);
          const atual = snap.exists ? (Number(snap.data().ultimoId) || 100) : 100;
          if (maiorId > atual) {
            tx.set(counterRef, { ultimoId: maiorId }, { merge: true });
          }
        });
      }

      return true;
    } finally {
      this._pendingWrites = Math.max(0, this._pendingWrites - 1);
    }
  }

  /**
   * Importação em lote (writeBatch) para migrar uma planilha .xlsx ou carga inicial para o Firestore.
   */
  async importarEmLote(listaAtividades, configs = null) {
    if (!this.db) throw new Error('Firestore não inicializado.');
    this._pendingWrites++;

    try {
      const etapasCfg = configs?.etapas || window.configuracoesPadrao?.etapas || [];
      if (Array.isArray(listaAtividades) && listaAtividades.length > 0) {
        await this.salvarLoteAtividades(listaAtividades, etapasCfg, { atualizarContador: true });
      }

      if (configs) {
        await this.salvarConfiguracoes(configs);
      }

      return true;
    } finally {
      this._pendingWrites = Math.max(0, this._pendingWrites - 1);
    }
  }
}

window.FirebaseService = FirebaseService;