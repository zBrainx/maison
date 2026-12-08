import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { ordenarPrendas } from '../servicios/ConsultaCatalogo.js';

/** Detalle de una colección: su descripción y SOLO sus prendas activas. */
export class VistaColeccion extends VistaBase {
  #coleccion; #raiz = null;

  constructor(ctx, params = {}) {
    super(ctx);
    const c = this.casa.obtenerColeccion(params.id);
    this.#coleccion = c?.activo ? c : null;
  }

  get titulo() { return this.#coleccion?.nombre ?? 'Colección no disponible'; }
  get opcionMenu() { return 'colecciones'; }

  render() {
    const c = this.#coleccion;
    const volver = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'volver' } }, '← Volver');
    if (!c) {
      this.#raiz = h('article', {}, volver, h('h1', { texto: 'Colección no disponible' }),
        h('p', { class: 'vacio', texto: 'Esta colección ya no está publicada o no existe.' }));
      return this.#raiz;
    }
    const prendas = ordenarPrendas(this.casa.prendas({ coleccionId: c.id, soloActivas: true }), 'nombre-asc');
    const favoritos = new Set(this.casa.favoritosDe());
    this.#raiz = h('article', {}, volver,
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / Colecciones / ${c.nombre}` }),
      h('h1', { texto: c.nombre }),
      h('p', { class: 'tarjeta-meta', texto: `${c.division === 'XV' ? 'XV años' : c.division} · ${c.temporada} ${c.anio}` }),
      h('p', { texto: c.descripcion }),
      c.inspiracion && h('p', {}, h('strong', { texto: 'Inspiración: ' }), c.inspiracion),
      h('h2', { texto: `Prendas de la colección (${prendas.length})` }),
      prendas.length
        ? h('div', { class: 'rejilla' }, prendas.map((p, i) => crearTarjetaPrenda(p, { coleccion: c, esFavorita: favoritos.has(p.id), prioridad: i < 4 })))
        : h('p', { class: 'vacio', texto: 'Esta colección aún no tiene prendas activas.' }));
    return this.#raiz;
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const { accion, id } = boton.dataset;
      if (accion === 'volver') this.ctx.volver('colecciones');
      else if (accion === 'ver') this.ctx.gestor.navegar('ficha', { id });
      else if (accion === 'favorito') {
        this.ctx.guardarFavorito(id);
        actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe()));
      }
    });
  }

  unmount() { super.unmount(); this.#raiz = null; }
}
