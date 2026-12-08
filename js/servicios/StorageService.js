/**
 * Guarda UN objeto JSON versionado bajo una clave propia. Nunca lanza: devuelve el resultado
 * para que la interfaz pueda avisar (datos corruptos, cuota agotada, almacenamiento bloqueado).
 */
export class StorageService {
  static CLAVE = 'maison-elegance-v1';
  static VERSION = 1;

  #clave;
  #almacen;
  #soloMemoria = false;

  /** @param {{clave?: string, almacen?: Storage|null}} opciones  `almacen: null` simula que no hay almacenamiento. */
  constructor({ clave = StorageService.CLAVE, almacen } = {}) {
    this.#clave = clave;
    this.#almacen = almacen === undefined ? StorageService.#detectar() : almacen;
  }

  static #detectar() {
    try {
      const a = globalThis.localStorage;
      const prueba = '__maison_prueba__';
      a.setItem(prueba, '1');
      a.removeItem(prueba);
      return a;
    } catch { return null; }
  }

  /** true si el último guardado falló o no hay almacenamiento: los cambios viven solo en memoria. */
  get soloMemoria() { return this.#soloMemoria || this.#almacen === null; }

  /** @returns {{estado: 'ok'|'vacio'|'corrupto'|'version'|'sin-almacenamiento', datos?: object, guardadoEn?: string}} */
  cargar() {
    if (!this.#almacen) return { estado: 'sin-almacenamiento' };
    let crudo;
    try { crudo = this.#almacen.getItem(this.#clave); } catch { return { estado: 'sin-almacenamiento' }; }
    if (crudo === null) return { estado: 'vacio' };

    let envoltorio;
    try { envoltorio = JSON.parse(crudo); } catch { this.#respaldarInvalido(crudo); return { estado: 'corrupto' }; }
    if (!envoltorio || typeof envoltorio !== 'object' || typeof envoltorio.datos !== 'object'
        || envoltorio.datos === null || typeof envoltorio.version !== 'number') {
      this.#respaldarInvalido(crudo);
      return { estado: 'corrupto' };
    }
    if (envoltorio.version !== StorageService.VERSION) return { estado: 'version', guardadoEn: envoltorio.guardadoEn };
    return { estado: 'ok', datos: envoltorio.datos, guardadoEn: envoltorio.guardadoEn };
  }

  /** @returns {{ok: boolean, motivo?: 'cuota'|'bloqueado'|'sin-almacenamiento'}} */
  guardar(datos) {
    if (!this.#almacen) return { ok: false, motivo: 'sin-almacenamiento' };
    try {
      const envoltorio = { version: StorageService.VERSION, guardadoEn: new Date().toISOString(), datos };
      this.#almacen.setItem(this.#clave, JSON.stringify(envoltorio));
      this.#soloMemoria = false;
      return { ok: true };
    } catch (error) {
      this.#soloMemoria = true;
      const cuota = error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
        || error?.code === 22 || error?.code === 1014;
      return { ok: false, motivo: cuota ? 'cuota' : 'bloqueado' };
    }
  }

  borrar() {
    try { this.#almacen?.removeItem(this.#clave); return true; } catch { return false; }
  }

  /** Conserva el texto original en una clave aparte para poder inspeccionarlo (mejor esfuerzo). */
  #respaldarInvalido(crudo) {
    try { this.#almacen.setItem(`${this.#clave}-invalido`, crudo); } catch { /* sin espacio: se ignora */ }
  }
}
