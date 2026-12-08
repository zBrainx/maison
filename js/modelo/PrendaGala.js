import { Prenda, exigirDivision } from './Prenda.js';
import { COMPLEMENTOS_POR_DIVISION } from './catalogo.js';

export class PrendaGala extends Prenda {
  constructor(datos) {
    exigirDivision(datos, 'Gala');
    super({ ...datos, division: 'Gala' });
  }

  /** Capa y cristales solo en vestidos: un traje admite únicamente bordado. */
  complementosPermitidos() {
    return this.categoria === 'Traje' ? ['Bordado'] : [...COMPLEMENTOS_POR_DIVISION.Gala];
  }

  detallesEspecificos() {
    return [{ etiqueta: 'Ocasión', valor: this.categoria }];
  }

  static desdeJSON(datos) { return new PrendaGala(datos); }
}
