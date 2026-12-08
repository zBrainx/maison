import { VistaBase } from '../VistaBase.js';
import { h } from '../../utilidades/dom.js';
import { PanelCrud } from '../../componentes/PanelCrud.js';

/** Vista de Backstage con un único panel CRUD (diseños, colecciones, clientes, citas). */
export class VistaBsCrud extends VistaBase {
  #config; #panel = null;
  constructor(ctx, config) { super(ctx); this.#config = config; }
  get titulo() { return this.#config.titulo; }

  render() {
    this.#panel = new PanelCrud(this.ctx, this.#config, { nivel: 1 });
    return h('article', {}, h('p', { class: 'ruta', texto: `Backstage / ${this.#config.titulo}` }), this.#panel.render());
  }
  mount() { this.#panel.mount(); }
  unmount() { super.unmount(); this.#panel?.destruir(); this.#panel = null; }
}
