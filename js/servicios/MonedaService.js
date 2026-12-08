import { MONEDAS } from '../modelo/catalogo.js';
import { ErrorValidacion, fechaISO } from '../modelo/validaciones.js';
import { ErrorApi, pedirJson } from './clienteHttp.js';

export const BASE_MXN = 'MXN';
export const FUENTE_TASAS = 'Frankfurter (frankfurter.dev)';

/** Redondeo a dos decimales (con corrección de coma flotante). */
export const redondear2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Tasas de cambio MXN → USD/EUR con Frankfurter v2.
 * Endpoint: GET {urlBase}/rate/MXN/{USD|EUR}  →  { date, base, quote, rate }
 * La URL es configurable. Nunca se inventan tasas: si no hay respuesta válida se lanza ErrorApi.
 */
export class MonedaService {
  #url; #tiempo; #fetch; #ahora;

  constructor({ urlBase = 'https://api.frankfurter.dev/v2', tiempoLimiteMs = 15000, fetchFn = (...a) => fetch(...a), ahora = () => new Date() } = {}) {
    this.#url = urlBase.replace(/\/+$/, '');
    this.#tiempo = tiempoLimiteMs;
    this.#fetch = fetchFn;
    this.#ahora = ahora;
  }

  get urlBase() { return this.#url; }

  /** @returns {Promise<{moneda, tasa, fechaReferencia, fuente, consultadaEn}>} unidades de `moneda` por 1 MXN */
  async obtenerTasa(moneda, { signal = null } = {}) {
    if (!MONEDAS.includes(moneda)) throw new ErrorValidacion('moneda', `La moneda debe ser una de: ${MONEDAS.join(', ')}.`);
    const dato = await pedirJson(this.#fetch, `${this.#url}/rate/${BASE_MXN}/${moneda}`, { tiempoLimiteMs: this.#tiempo, signal });
    return MonedaService.validar(dato, moneda, this.#ahora());
  }

  /** Comprueba estructura y coherencia de la respuesta (no basta con que sea JSON). */
  static validar(dato, moneda, ahora = new Date()) {
    const falla = (detalle) => new ErrorApi('datos', `La respuesta del servicio está incompleta o no es válida (${detalle}).`);
    if (!dato || typeof dato !== 'object' || Array.isArray(dato)) throw falla('no es un objeto');
    if (typeof dato.rate !== 'number' || !Number.isFinite(dato.rate) || dato.rate <= 0) throw falla('tasa ausente, no numérica o no positiva');
    if (String(dato.base).toUpperCase() !== BASE_MXN) throw falla('la moneda base no es MXN');
    if (String(dato.quote).toUpperCase() !== moneda) throw falla('la moneda de destino no corresponde a la solicitada');
    try { fechaISO(dato.date, 'date'); } catch { throw falla('fecha de referencia inválida'); }
    return { moneda, tasa: dato.rate, fechaReferencia: dato.date, fuente: FUENTE_TASAS, consultadaEn: ahora.toISOString() };
  }

  /** totalMXN × unidades de destino por MXN, a dos decimales. */
  static convertir(totalMXN, tasa) { return redondear2(totalMXN * tasa); }
}
