import { MONEDAS } from '../modelo/catalogo.js';
import { fechaISO } from '../modelo/validaciones.js';

/**
 * Última tasa VÁLIDA por moneda, en su propia clave de localStorage (separada de los datos de negocio).
 * Tolera almacenamiento bloqueado o dañado: nunca lanza y nunca devuelve un registro inválido.
 */
export class CacheTasas {
  static CLAVE = 'maison-elegance-tasas-v1';
  #almacen; #memoria = {};

  constructor({ almacen } = {}) {
    if (almacen !== undefined) { this.#almacen = almacen; return; }
    try { const a = globalThis.localStorage; a.setItem('__t__', '1'); a.removeItem('__t__'); this.#almacen = a; } catch { this.#almacen = null; }
  }

  static #valido(r) {
    try {
      if (!r || !MONEDAS.includes(r.moneda) || typeof r.tasa !== 'number' || !Number.isFinite(r.tasa) || r.tasa <= 0) return false;
      fechaISO(r.fechaReferencia, 'fechaReferencia');
      return typeof r.fuente === 'string' && r.fuente !== '' && !Number.isNaN(Date.parse(r.consultadaEn));
    } catch { return false; }
  }

  #leer() {
    try {
      const crudo = this.#almacen?.getItem(CacheTasas.CLAVE);
      const o = crudo ? JSON.parse(crudo) : null;
      return o && o.version === 1 && o.tasas && typeof o.tasas === 'object' ? o.tasas : {};
    } catch { return {}; }
  }

  guardar(tasa) {
    if (!CacheTasas.#valido(tasa)) return false;
    const registro = { moneda: tasa.moneda, tasa: tasa.tasa, fechaReferencia: tasa.fechaReferencia, fuente: tasa.fuente, consultadaEn: tasa.consultadaEn };
    this.#memoria[tasa.moneda] = registro;
    try { this.#almacen?.setItem(CacheTasas.CLAVE, JSON.stringify({ version: 1, tasas: { ...this.#leer(), [tasa.moneda]: registro } })); } catch { /* queda en memoria */ }
    return true;
  }

  obtener(moneda) {
    const r = this.#memoria[moneda] ?? this.#leer()[moneda];
    return CacheTasas.#valido(r) ? { ...r } : null;
  }
}
