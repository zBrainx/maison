import { Prenda, exigirDivision } from './Prenda.js';
import { COMPLEMENTOS_POR_DIVISION, TIPOS_COLA, ESCOTES } from './catalogo.js';
import { enLista, subconjunto } from './validaciones.js';

export class PrendaNovia extends Prenda {
  #tipoCola; #escote; #complementos;

  constructor(datos) {
    exigirDivision(datos, 'Novia');
    super({ ...datos, division: 'Novia' });
    this.tipoCola = datos.tipoCola;
    this.escote = datos.escote;
    this.complementos = datos.complementos ?? [];
  }

  get tipoCola() { return this.#tipoCola; }
  set tipoCola(v) { this.#tipoCola = enLista(v, TIPOS_COLA, 'tipoCola'); }
  get escote() { return this.#escote; }
  set escote(v) { this.#escote = enLista(v, ESCOTES, 'escote'); }
  get complementos() { return [...this.#complementos]; }
  set complementos(v) { this.#complementos = subconjunto(v, COMPLEMENTOS_POR_DIVISION.Novia, 'complementos'); }

  complementosPermitidos() { return this.complementos; }

  detallesEspecificos() {
    return [
      { etiqueta: 'Tipo de cola', valor: this.#tipoCola },
      { etiqueta: 'Escote', valor: this.#escote },
    ];
  }

  toJSON() {
    return { ...super.toJSON(), tipoCola: this.#tipoCola, escote: this.#escote, complementos: [...this.#complementos] };
  }

  static desdeJSON(datos) { return new PrendaNovia(datos); }
}
