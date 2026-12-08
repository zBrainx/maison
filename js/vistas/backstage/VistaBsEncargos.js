import { VistaBase } from '../VistaBase.js';
import { h } from '../../utilidades/dom.js';
import { PanelCrud } from '../../componentes/PanelCrud.js';
import { configEncargos, configCotizaciones } from './configs.js';

/** Encargos y, debajo, las cotizaciones guardadas que los originan. */
export class VistaBsEncargos extends VistaBase {
  #paneles = [];
  get titulo() { return 'Encargos'; }

  render() {
    this.#paneles = [new PanelCrud(this.ctx, configEncargos(), { nivel: 1 }), new PanelCrud(this.ctx, configCotizaciones(), { nivel: 2 })];
    return h('article', {}, h('p', { class: 'ruta', texto: 'Backstage / Encargos' }), this.#paneles.map((p) => p.render()));
  }
  mount() { this.#paneles.forEach((p) => p.mount()); }
  unmount() { super.unmount(); this.#paneles.forEach((p) => p.destruir()); this.#paneles = []; }
}
