import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { disenosActivos } from '../servicios/ConsultaEditorial.js';

/** Detalle de una técnica. Solo enlaza diseños ACTIVOS: si uno se desactiva, simplemente deja de mostrarse. */
export class VistaTecnica extends VistaBase {
  #tecnica; #raiz = null;
  constructor(ctx, params = {}) { super(ctx); this.#tecnica = this.casa.tecnicas().find((t) => t.id === params.id) ?? null; }
  get titulo() { return this.#tecnica?.titulo ?? 'Técnica no disponible'; }
  get opcionMenu() { return 'savoir'; }

  render() {
    const t = this.#tecnica;
    const volver = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'volver' } }, '← Volver');
    if (!t) {
      this.#raiz = h('article', {}, volver, h('h1', { texto: 'Técnica no disponible' }), h('p', { class: 'vacio', texto: 'Esta técnica ya no está publicada o no existe.' }));
      return this.#raiz;
    }
    const casa = this.casa;
    const colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));
    const favoritos = new Set(casa.favoritosDe());
    const disenos = disenosActivos(casa, t.disenoIds);
    this.#raiz = h('article', { class: 'detalle-editorial' }, volver,
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / Savoir-Faire / ${t.titulo}` }),
      h('h1', { texto: t.titulo }),
      h('p', { class: 'tarjeta-meta', texto: t.categoria }),
      h('div', { class: 'detalle-imagen' }, h('img', { src: t.imagen, alt: `Ilustración de la técnica ${t.titulo}`, width: 800, height: 520 })),
      h('p', { texto: t.descripcion }),
      h('h2', { texto: 'Etapas del proceso' }),
      h('ol', { class: 'etapas-lista' }, t.etapas.map((e) => h('li', { texto: e }))),
      h('h2', { texto: 'Diseños que usan esta técnica' }),
      disenos.length
        ? h('div', { class: 'rejilla' }, disenos.map((p) => crearTarjetaPrenda(p, { coleccion: colecciones.get(p.coleccionId), esFavorita: favoritos.has(p.id) })))
        : h('p', { class: 'vacio', texto: 'Por ahora esta técnica no tiene diseños publicados.' }),
      h('p', { class: 'nota', texto: 'Contenido ficticio de carácter académico; no corresponde a certificaciones reales de alta costura.' }));
    return this.#raiz;
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const { accion, id } = boton.dataset;
      if (accion === 'volver') this.ctx.volver('savoir');
      else if (accion === 'ver') this.ctx.gestor.navegar('ficha', { id });
      else if (accion === 'favorito') { this.ctx.guardarFavorito(id); actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe())); }
    });
  }
  unmount() { super.unmount(); this.#raiz = null; }
}
