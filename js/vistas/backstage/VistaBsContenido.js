import { VistaBase } from '../VistaBase.js';
import { h } from '../../utilidades/dom.js';
import { PanelCrud } from '../../componentes/PanelCrud.js';
import { configTecnicas, configEventos, configArticulos } from './configs.js';

const PESTANAS = [['tecnicas', 'Técnicas', configTecnicas], ['eventos', 'Eventos', configEventos], ['articulos', 'Artículos', configArticulos]];

/** Técnicas, eventos y artículos en una sola vista: solo el panel activo existe en el DOM. */
export class VistaBsContenido extends VistaBase {
  #raiz = null; #zona = null; #panel = null; #activa = 'tecnicas';
  get titulo() { return 'Contenido'; }

  render() {
    this.#zona = h('div', { class: 'zona-pestana' });
    this.#raiz = h('article', {},
      h('p', { class: 'ruta', texto: 'Backstage / Contenido' }), h('h1', { texto: 'Contenido' }),
      h('p', { texto: 'Gestiona las técnicas de Savoir-Faire, los eventos de Runway Experience y los artículos de Fashion Journal. Las referencias a diseños y colecciones se validan.' }),
      h('div', { class: 'pestanas', role: 'group', 'aria-label': 'Tipo de contenido' },
        PESTANAS.map(([clave, etiqueta]) => h('button', { type: 'button', class: 'btn btn-secundario', 'aria-pressed': String(clave === this.#activa), datos: { pestana: clave }, texto: etiqueta }))),
      this.#zona);
    this.#mostrar(this.#activa);
    return this.#raiz;
  }

  #mostrar(clave) {
    this.#panel?.destruir();
    this.#activa = clave;
    const [, , fabrica] = PESTANAS.find(([c]) => c === clave);
    this.#panel = new PanelCrud(this.ctx, fabrica(), { nivel: 2 });
    this.#zona.replaceChildren(this.#panel.render());
    this.#panel.mount();
    this.#raiz.querySelectorAll('button[data-pestana]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pestana === clave)));
  }

  mount() {
    this.#panel.mount();
    this.escuchar(this.#raiz, 'click', (e) => {
      const b = e.target.closest('button[data-pestana]');
      if (b && b.dataset.pestana !== this.#activa) this.#mostrar(b.dataset.pestana);
    });
  }
  unmount() { super.unmount(); this.#panel?.destruir(); this.#panel = null; }
}
