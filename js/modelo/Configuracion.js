import { TIPOS_PRENDA, SILUETAS, CONFECCIONES, COMPLEMENTOS, ESCOTES, SOLAPAS, RANGOS_MEDIDAS } from './catalogo.js';
import {
  identificador, identificadorOpcional, enLista, textoOpcional, subconjunto, numeroEnRango, ErrorValidacion,
} from './validaciones.js';

/**
 * Borrador de configuración del Atelier. Los campos opcionales pueden estar vacíos mientras se edita;
 * la validación completa para cotizar se agrega en CotizadorService (etapa 5).
 */
export class Configuracion {
  #id; #prendaId; #tipo; #silueta; #tejido; #color; #escote; #mangas; #detalles; #confeccion; #medidas;

  constructor(datos) {
    this.#id = identificador(datos.id, 'id');
    this.#prendaId = identificadorOpcional(datos.prendaId, 'prendaId');
    this.tipo = datos.tipo;
    this.silueta = datos.silueta ?? null;
    this.tejido = datos.tejido ?? '';
    this.color = datos.color ?? '';
    this.escote = datos.escote ?? '';
    this.mangas = datos.mangas ?? '';
    this.detalles = datos.detalles ?? [];
    this.confeccion = datos.confeccion ?? 'Estándar';
    this.medidas = datos.medidas ?? null;
  }

  get id() { return this.#id; }
  get prendaId() { return this.#prendaId; }
  get tipo() { return this.#tipo; }
  set tipo(v) { this.#tipo = enLista(v, TIPOS_PRENDA, 'tipo'); }
  get silueta() { return this.#silueta; }
  set silueta(v) { this.#silueta = v === null ? null : enLista(v, SILUETAS, 'silueta'); }
  get tejido() { return this.#tejido; }
  set tejido(v) { this.#tejido = textoOpcional(v, 'tejido', { max: 40 }); }
  get color() { return this.#color; }
  set color(v) { this.#color = textoOpcional(v, 'color', { max: 40 }); }
  get escote() { return this.#escote; }
  set escote(v) { this.#escote = v === '' ? '' : enLista(v, [...ESCOTES, ...SOLAPAS], 'escote'); }
  get mangas() { return this.#mangas; }
  set mangas(v) { this.#mangas = textoOpcional(v, 'mangas', { max: 20 }); }
  get detalles() { return [...this.#detalles]; }
  set detalles(v) { this.#detalles = subconjunto(v, COMPLEMENTOS, 'detalles'); }
  get confeccion() { return this.#confeccion; }
  set confeccion(v) { this.#confeccion = enLista(v, CONFECCIONES, 'confeccion'); }
  get medidas() { return this.#medidas ? { ...this.#medidas } : null; }
  set medidas(v) {
    if (v === null || v === undefined) { this.#medidas = null; return; }
    if (typeof v !== 'object') throw new ErrorValidacion('medidas', 'Las medidas deben ser un objeto.');
    const limpio = {};
    for (const [campo, [min, max]] of Object.entries(RANGOS_MEDIDAS)) {
      limpio[campo] = numeroEnRango(v[campo], campo, min, max);
    }
    this.#medidas = limpio;
  }

  toJSON() {
    return {
      id: this.#id, prendaId: this.#prendaId, tipo: this.#tipo, silueta: this.#silueta, tejido: this.#tejido,
      color: this.#color, escote: this.#escote, mangas: this.#mangas, detalles: [...this.#detalles],
      confeccion: this.#confeccion, medidas: this.medidas,
    };
  }

  static desdeJSON(datos) { return new Configuracion(datos); }
}
