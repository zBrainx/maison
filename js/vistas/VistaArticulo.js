import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { formatearFecha } from '../utilidades/formato.js';
import { fuenteSegura, parrafos } from '../servicios/ConsultaEditorial.js';

/** Lectura de un artículo. Todo el texto se inserta con textContent: nada del contenido se interpreta como HTML. */
export class VistaArticulo extends VistaBase {
  #articulo; #raiz = null;
  constructor(ctx, params = {}) { super(ctx); this.#articulo = this.casa.articulos().find((a) => a.id === params.id) ?? null; }
  get titulo() { return this.#articulo?.titulo ?? 'Artículo no disponible'; }
  get opcionMenu() { return 'journal'; }

  render() {
    const a = this.#articulo;
    const volver = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'volver' } }, '← Volver');
    if (!a) {
      this.#raiz = h('article', {}, volver, h('h1', { texto: 'Artículo no disponible' }), h('p', { class: 'vacio', texto: 'Este artículo ya no está publicado o no existe.' }));
      return this.#raiz;
    }
    const fuente = a.fuente ? fuenteSegura(a.fuente) : null;
    this.#raiz = h('article', { class: 'detalle-editorial lectura' }, volver,
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / Fashion Journal / ${a.categoria}` }),
      h('h1', { texto: a.titulo }),
      h('p', { class: 'tarjeta-meta' }, `${a.categoria} · Por ${a.autor} · `, h('time', { datetime: a.fecha, texto: formatearFecha(a.fecha) })),
      h('div', { class: 'detalle-imagen' }, h('img', { src: a.imagen, alt: `Imagen del artículo ${a.titulo}`, width: 800, height: 520 })),
      h('div', { class: 'articulo-cuerpo' }, parrafos(a.cuerpo).map((p) => h('p', { texto: p }))),
      fuente && h('p', { class: 'fuente' }, 'Fuente: ',
        h('a', { href: fuente.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Fuente: ${fuente.hostname} (se abre en una pestaña nueva)` }, fuente.hostname)));
    return this.#raiz;
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => { if (e.target.closest('button[data-accion="volver"]')) this.ctx.volver('journal'); });
  }
  unmount() { super.unmount(); this.#raiz = null; }
}
