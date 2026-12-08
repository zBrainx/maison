import { MONEDAS } from './catalogo.js';
import {
  ErrorValidacion, identificador, identificadorOpcional, texto, importe, precioPositivo, fechaISO, enLista, booleano, marcaTiempo,
} from './validaciones.js';
import { Configuracion } from './Configuracion.js';

/**
 * Cotización inmutable salvo por la conversión de moneda. Guarda una COPIA de la configuración
 * y su desglose, de modo que cambiar el catálogo después no altera sus importes.
 */
export class Cotizacion {
  #id; #configuracion; #desglose; #totalMXN; #fecha; #clienteId; #conversion;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.#configuracion = new Configuracion(datos.configuracion);
    this.#desglose = Cotizacion.#validarDesglose(datos.desglose);
    this.#totalMXN = precioPositivo(datos.totalMXN, 'totalMXN');
    const suma = this.#desglose.reduce((acc, linea) => acc + linea.importe, 0);
    if (Math.abs(suma - this.#totalMXN) >= 0.005) {
      throw new ErrorValidacion('totalMXN', 'El total no coincide con la suma del desglose.');
    }
    this.#fecha = fechaISO(datos.fecha, 'fecha');
    this.#clienteId = identificadorOpcional(datos.clienteId, 'clienteId');
    this.#conversion = datos.conversion ? Cotizacion.#validarConversion(datos.conversion, this.#totalMXN) : null;
  }

  static #validarDesglose(valor) {
    if (!Array.isArray(valor) || valor.length === 0) throw new ErrorValidacion('desglose', 'El desglose es obligatorio.');
    return valor.map((l) => ({ concepto: texto(l?.concepto, 'concepto', { max: 100 }), importe: importe(l?.importe, 'importe') }));
  }

  /** La conversión guardada debe ser coherente: resultado ≈ total × tasa (tolerancia de un centavo por redondeo). */
  static #validarConversion(c, total) {
    const tasa = precioPositivo(c?.tasa, 'tasa');
    const resultado = precioPositivo(c?.resultado, 'resultado');
    if (Math.abs(resultado - total * tasa) > 0.01) throw new ErrorValidacion('resultado', 'El resultado de la conversión no coincide con el total × la tasa.');
    return {
      moneda: enLista(c.moneda, MONEDAS, 'moneda'), tasa, resultado,
      fechaReferencia: fechaISO(c.fechaReferencia, 'fechaReferencia'),
      fuente: texto(c.fuente, 'fuente', { max: 120 }),
      consultadaEn: c.consultadaEn ? marcaTiempo(c.consultadaEn, 'consultadaEn') : null,
      esRespaldo: booleano(c.esRespaldo ?? false, 'esRespaldo'),
    };
  }

  get id() { return this.#id; }
  get configuracion() { return new Configuracion(this.#configuracion.toJSON()); }
  get prendaId() { return this.#configuracion.prendaId; }
  get desglose() { return this.#desglose.map((l) => ({ ...l })); }
  get totalMXN() { return this.#totalMXN; }
  get fecha() { return this.#fecha; }
  get clienteId() { return this.#clienteId; }
  get conversion() { return this.#conversion ? { ...this.#conversion } : null; }

  registrarConversion(conversion) { this.#conversion = Cotizacion.#validarConversion(conversion, this.#totalMXN); }

  toJSON() {
    return {
      id: this.#id, configuracion: this.#configuracion.toJSON(), desglose: this.desglose,
      totalMXN: this.#totalMXN, fecha: this.#fecha, clienteId: this.#clienteId, conversion: this.conversion,
    };
  }

  static desdeJSON(datos) { return new Cotizacion(datos); }
}
