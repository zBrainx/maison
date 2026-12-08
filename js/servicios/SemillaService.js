import { ErrorDatos } from '../modelo/validaciones.js';

/** Carga las semillas JSON con Fetch. Solo lee: nunca escribe archivos del proyecto. */
export class SemillaService {
  static ENTIDADES = Object.freeze([
    'identidad', 'colecciones', 'prendas', 'clientes', 'citas', 'cotizaciones', 'encargos', 'tecnicas', 'eventos', 'articulos',
  ]);

  #base; #tiempoLimiteMs; #fetch;

  constructor({ base = 'datos/', tiempoLimiteMs = 15000, fetchFn = (...args) => fetch(...args) } = {}) {
    this.#base = base;
    this.#tiempoLimiteMs = tiempoLimiteMs;
    this.#fetch = fetchFn;
  }

  async cargar() {
    const pares = await Promise.all(SemillaService.ENTIDADES.map(async (nombre) => [nombre, await this.#leer(`${nombre}.json`)]));
    return Object.fromEntries(pares);
  }

  async #leer(archivo) {
    let respuesta;
    try {
      respuesta = await this.#fetch(`${this.#base}${archivo}`, { signal: AbortSignal.timeout(this.#tiempoLimiteMs) });
    } catch (error) {
      const agotado = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new ErrorDatos(agotado ? `Tiempo agotado al cargar ${archivo}.` : `No se pudo cargar ${archivo}. Revisa la conexión o abre el sitio desde un servidor HTTP.`);
    }
    if (!respuesta.ok) throw new ErrorDatos(`No se pudo cargar ${archivo} (HTTP ${respuesta.status}).`);
    try { return await respuesta.json(); } catch { throw new ErrorDatos(`${archivo} no contiene JSON válido.`); }
  }
}
