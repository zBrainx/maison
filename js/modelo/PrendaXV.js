import { Prenda, exigirDivision } from './Prenda.js';
import { COMPLEMENTOS_POR_DIVISION, TEMATICAS_XV } from './catalogo.js';
import { enLista, subconjunto, booleano } from './validaciones.js';

export class PrendaXV extends Prenda {
  #tematica; #complementos; #mangasDesmontables;

  constructor(datos) {
    exigirDivision(datos, 'XV');
    super({ ...datos, division: 'XV' });
    this.tematica = datos.tematica;
    this.complementos = datos.complementos ?? [];
    this.mangasDesmontables = datos.mangasDesmontables ?? false;
  }

  get tematica() { return this.#tematica; }
  set tematica(v) { this.#tematica = enLista(v, TEMATICAS_XV, 'tematica'); }
  get complementos() { return [...this.#complementos]; }
  set complementos(v) { this.#complementos = subconjunto(v, COMPLEMENTOS_POR_DIVISION.XV, 'complementos'); }
  get mangasDesmontables() { return this.#mangasDesmontables; }
  set mangasDesmontables(v) { this.#mangasDesmontables = booleano(v, 'mangasDesmontables'); }

  complementosPermitidos() { return this.complementos; }

  etiquetaCategoria() { return this.#tematica; }

  detallesEspecificos() {
    return [
      { etiqueta: 'Temática', valor: this.#tematica },
      { etiqueta: 'Tejido', valor: this.material },
      { etiqueta: 'Mangas desmontables', valor: this.#mangasDesmontables ? 'Sí' : 'No' },
    ];
  }

  toJSON() {
    return {
      ...super.toJSON(), tematica: this.#tematica, complementos: [...this.#complementos],
      mangasDesmontables: this.#mangasDesmontables,
    };
  }

  static desdeJSON(datos) { return new PrendaXV(datos); }
}
