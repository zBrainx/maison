/**
 * Estado de interfaz de la aplicación (modo, vista activa y filtros por vista).
 * El DOM nunca es fuente de verdad: las vistas leen y escriben aquí.
 */
export class EstadoAplicacion {
  static MODOS = Object.freeze(['publico', 'backstage']);

  #modo = 'publico';
  #vistaActiva = null;
  #filtros = new Map();
  #escuchas = new Set();
  #borradorAtelier = null;

  get modo() { return this.#modo; }
  get vistaActiva() { return this.#vistaActiva; }

  cambiarModo(modo) {
    if (!EstadoAplicacion.MODOS.includes(modo)) throw new RangeError(`Modo no válido: ${modo}`);
    if (modo === this.#modo) return;
    this.#modo = modo;
    this.#notificar();
  }

  establecerVistaActiva(id) {
    this.#vistaActiva = id;
    this.#notificar();
  }

  /** Guarda una copia superficial de los filtros de una vista (para que "Volver" los restaure). */
  guardarFiltros(clave, filtros) { this.#filtros.set(clave, { ...filtros }); }
  obtenerFiltros(clave) { return { ...(this.#filtros.get(clave) ?? {}) }; }
  limpiarFiltros(clave) { this.#filtros.delete(clave); }

  /** Borrador del Atelier conservado solo en memoria (se pierde al recargar). */
  get borradorAtelier() { return this.#borradorAtelier ? structuredClone(this.#borradorAtelier) : null; }
  set borradorAtelier(valor) { this.#borradorAtelier = valor ? structuredClone(valor) : null; }

  suscribir(escucha) {
    this.#escuchas.add(escucha);
    return () => this.#escuchas.delete(escucha);
  }

  #notificar() {
    const instantanea = { modo: this.#modo, vistaActiva: this.#vistaActiva };
    this.#escuchas.forEach((escucha) => escucha(instantanea));
  }
}
