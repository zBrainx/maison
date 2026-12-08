import { ErrorApi, pedirJson } from './clienteHttp.js';

/**
 * Catálogo de países (REST Countries v3.1) para elegir la moneda de conversión según el país del cliente.
 * Endpoint: GET {url}/all?fields=name,cca2,currencies,translations   (`fields` es obligatorio, máximo 10).
 * Si el servicio falla se usa una lista local de RESPALDO, siempre marcada como tal.
 */
export class PaisesService {
  #url; #respaldoUrl; #tiempo; #fetch; #fetchLocal; #cache = null;

  constructor({ url = 'https://restcountries.com/v3.1', respaldoUrl = 'datos/paises-respaldo.json', tiempoLimiteMs = 15000,
    fetchFn = (...a) => fetch(...a), fetchLocal = fetchFn } = {}) {
    this.#url = url.replace(/\/+$/, ''); this.#respaldoUrl = respaldoUrl; this.#tiempo = tiempoLimiteMs; this.#fetch = fetchFn; this.#fetchLocal = fetchLocal;
  }

  /** Normaliza registros del servicio; descarta los incompletos. */
  static normalizar(lista) {
    if (!Array.isArray(lista)) throw new ErrorApi('datos', 'La respuesta del servicio de países no es una lista.');
    const paises = [];
    for (const r of lista) {
      const codigo = r?.cca2 ?? r?.codigo;
      const nombre = r?.translations?.spa?.common ?? r?.name?.common ?? r?.nombre;
      const monedas = Array.isArray(r?.monedas) ? r.monedas : Object.keys(r?.currencies ?? {});
      if (typeof codigo !== 'string' || !/^[A-Za-z]{2}$/.test(codigo) || typeof nombre !== 'string' || !nombre.trim()) continue;
      paises.push({ codigo: codigo.toUpperCase(), nombre: nombre.trim(), monedas: monedas.filter((m) => typeof m === 'string' && /^[A-Za-z]{3}$/.test(m)).map((m) => m.toUpperCase()) });
    }
    if (!paises.length) throw new ErrorApi('datos', 'La respuesta del servicio de países no contiene registros válidos.');
    return paises.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** @returns {Promise<{paises: object[], esRespaldo: boolean, motivo?: string}>} */
  async listar({ signal = null } = {}) {
    if (this.#cache) return this.#cache;
    try {
      const datos = await pedirJson(this.#fetch, `${this.#url}/all?fields=name,cca2,currencies,translations`, { tiempoLimiteMs: this.#tiempo, signal });
      return (this.#cache = { paises: PaisesService.normalizar(datos), esRespaldo: false });
    } catch (error) {
      if (!(error instanceof ErrorApi) || error.tipo === 'cancelada') throw error;
      try {
        const local = await pedirJson(this.#fetchLocal, this.#respaldoUrl, { tiempoLimiteMs: this.#tiempo, signal });
        return { paises: PaisesService.normalizar(local), esRespaldo: true, motivo: error.message };   // sin cachear: se reintenta la API después
      } catch { throw error; }
    }
  }

  /**
   * Propone USD o EUR según las monedas del país. Solo esas dos están disponibles en la cotización.
   * @returns {{moneda: 'USD'|'EUR'|null, mensaje: string}}
   */
  static sugerirMoneda(pais) {
    if (!pais) return { moneda: null, mensaje: '' };
    const m = pais.monedas;
    if (m.includes('EUR')) return { moneda: 'EUR', mensaje: `${pais.nombre} usa el euro: se seleccionó EUR.` };
    if (m.includes('USD')) return { moneda: 'USD', mensaje: `${pais.nombre} usa el dólar estadounidense: se seleccionó USD.` };
    if (m.includes('MXN')) return { moneda: null, mensaje: `${pais.nombre} usa el peso mexicano: el total ya está en MXN. Elige USD o EUR si quieres compararlo.` };
    const local = m.length ? `${m.join(', ')}` : 'una moneda no disponible';
    return { moneda: null, mensaje: `${pais.nombre} usa ${local}, que no está disponible aquí. Elige USD o EUR.` };
  }
}
