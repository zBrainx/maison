import { ErrorValidacion } from '../modelo/validaciones.js';
import { ErrorApi } from './clienteHttp.js';
import { MonedaService } from './MonedaService.js';
import { CacheTasas } from './CacheTasas.js';

/**
 * Orquesta MonedaService + CacheTasas.
 *  - Éxito: guarda la tasa como «última válida» y devuelve la conversión.
 *  - Fallo: devuelve el error y, si existe, la tasa de respaldo con su antigüedad. El respaldo NUNCA se
 *    aplica solo: la interfaz lo ofrece y el usuario decide; siempre queda marcado (`esRespaldo`).
 */
export class ConversionService {
  #moneda; #cache; #ahora;

  constructor({ moneda = new MonedaService(), cache = new CacheTasas(), ahora = () => new Date() } = {}) {
    this.#moneda = moneda; this.#cache = cache; this.#ahora = ahora;
  }

  #armar(totalMXN, t, esRespaldo) {
    return { moneda: t.moneda, tasa: t.tasa, resultado: MonedaService.convertir(totalMXN, t.tasa), fechaReferencia: t.fechaReferencia, fuente: t.fuente, consultadaEn: t.consultadaEn, esRespaldo };
  }

  #antiguedadDias(r) { return Math.max(0, Math.floor((this.#ahora() - Date.parse(r.consultadaEn)) / 86_400_000)); }

  /** @returns {Promise<{estado:'exito', conversion}|{estado:'error', error: ErrorApi, respaldo: object|null}|{estado:'cancelada'}>} */
  async convertir(totalMXN, moneda, { signal = null } = {}) {
    if (typeof totalMXN !== 'number' || !Number.isFinite(totalMXN) || totalMXN <= 0) throw new ErrorValidacion('totalMXN', 'El total debe ser un número mayor que cero.');
    try {
      const tasa = await this.#moneda.obtenerTasa(moneda, { signal });
      this.#cache.guardar(tasa);
      return { estado: 'exito', conversion: this.#armar(totalMXN, tasa, false) };
    } catch (error) {
      if (!(error instanceof ErrorApi)) throw error;
      if (error.tipo === 'cancelada') return { estado: 'cancelada' };
      const r = this.#cache.obtener(moneda);
      return { estado: 'error', error, respaldo: r ? { ...r, antiguedadDias: this.#antiguedadDias(r) } : null };
    }
  }

  /** Conversión con la última tasa guardada, marcada como respaldo. null si no hay ninguna. */
  desdeRespaldo(totalMXN, moneda) {
    const r = this.#cache.obtener(moneda);
    return r ? this.#armar(totalMXN, r, true) : null;
  }
}
