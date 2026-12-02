// js/utils/eventBus.js
class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(evento, handler) {
    if (!evento || typeof handler !== 'function') return () => {};
    if (!this._listeners.has(evento)) {
      this._listeners.set(evento, new Set());
    }
    this._listeners.get(evento).add(handler);
    return () => this.off(evento, handler);
  }

  off(evento, handler) {
    const set = this._listeners.get(evento);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) {
      this._listeners.delete(evento);
    }
  }

  emit(evento, payload) {
    const set = this._listeners.get(evento);
    if (!set) return;
    set.forEach((handler) => {
      try {
        handler(payload);
      } catch (err) {
        console.error(`Erro no listener do evento "${evento}":`, err);
      }
    });
  }
}

window.EventBus = EventBus;
