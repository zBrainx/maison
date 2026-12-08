import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { formatearFecha } from '../utilidades/formato.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { disenosActivos } from '../servicios/ConsultaEditorial.js';

/** Detalle de un evento: galería Anterior/Siguiente con contador y las prendas activas en su orden de pasarela. */
export class VistaEvento extends VistaBase {
  #evento; #raiz = null; #indice = 0; #img = null; #contador = null; #prev = null; #sig = null;

  constructor(ctx, params = {}) { super(ctx); this.#evento = this.casa.eventos().find((e) => e.id === params.id) ?? null; }
  get titulo() { return this.#evento?.titulo ?? 'Evento no disponible'; }
  get opcionMenu() { return 'runway'; }

  render() {
    const ev = this.#evento;
    const volver = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'volver' } }, '← Volver');
    if (!ev) {
      this.#raiz = h('article', {}, volver, h('h1', { texto: 'Evento no disponible' }), h('p', { class: 'vacio', texto: 'Este evento ya no está publicado o no existe.' }));
      return this.#raiz;
    }
    const casa = this.casa;
    const coleccion = casa.obtenerColeccion(ev.coleccionId);
    const colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));
    const favoritos = new Set(casa.favoritosDe());
    const disenos = disenosActivos(casa, ev.disenoIds);

    this.#img = h('img', { class: 'galeria-img', width: 800, height: 520 });
    this.#contador = h('p', { class: 'contador-galeria', role: 'status', 'aria-live': 'polite' });
    this.#prev = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'anterior' } }, '← Anterior');
    this.#sig = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'siguiente' } }, 'Siguiente →');

    this.#raiz = h('article', { class: 'detalle-editorial' }, volver,
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / Runway Experience / ${ev.titulo}` }),
      h('h1', { texto: ev.titulo }),
      h('p', { class: 'tarjeta-meta' }, h('time', { datetime: ev.fecha, texto: formatearFecha(ev.fecha) }), ` · ${ev.lugar} · `, h('strong', { texto: ev.estadoEn() })),
      h('p', { texto: ev.descripcion }),
      coleccion && h('p', {}, 'Colección: ', h('button', { type: 'button', class: 'btn btn-secundario btn-chico', datos: { accion: 'coleccion', id: coleccion.id } }, coleccion.nombre)),
      h('div', { class: 'galeria-evento', role: 'group', 'aria-label': 'Galería del evento' }, h('div', { class: 'detalle-imagen' }, this.#img),
        h('div', { class: 'galeria-controles' }, this.#prev, this.#contador, this.#sig)),
      h('h2', { texto: 'Prendas de la pasarela' }),
      disenos.length
        ? h('ol', { class: 'rejilla lista-look' }, disenos.map((p, i) => h('li', {}, h('p', { class: 'look', texto: `Look ${i + 1}` }),
          crearTarjetaPrenda(p, { coleccion: colecciones.get(p.coleccionId), esFavorita: favoritos.has(p.id) }))))
        : h('p', { class: 'vacio', texto: 'Este evento no tiene prendas publicadas por ahora.' }));
    this.#pintarGaleria();
    return this.#raiz;
  }

  #pintarGaleria() {
    const ev = this.#evento; const n = ev.imagenes.length; const i = this.#indice;
    this.#img.src = ev.imagenes[i];
    this.#img.alt = `${ev.titulo}: imagen ${i + 1} de ${n}`;
    this.#contador.textContent = `Imagen ${i + 1} de ${n}`;
    const activo = document.activeElement;
    this.#prev.disabled = i === 0;
    this.#sig.disabled = i === n - 1;
    // Un botón que se deshabilita pierde el foco: se pasa al otro para no dejar al usuario de teclado en el vacío.
    if (activo === this.#prev && this.#prev.disabled && !this.#sig.disabled) this.#sig.focus();
    if (activo === this.#sig && this.#sig.disabled && !this.#prev.disabled) this.#prev.focus();
  }

  #mover(delta) {
    const n = this.#evento.imagenes.length;
    const nuevo = Math.min(n - 1, Math.max(0, this.#indice + delta));
    if (nuevo === this.#indice) return;
    this.#indice = nuevo;
    this.#pintarGaleria();
  }

  mount() {
    if (!this.#evento) { this.escuchar(this.#raiz, 'click', () => this.ctx.volver('runway')); return; }
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const { accion, id } = boton.dataset;
      if (accion === 'volver') this.ctx.volver('runway');
      else if (accion === 'anterior') this.#mover(-1);
      else if (accion === 'siguiente') this.#mover(1);
      else if (accion === 'ver') this.ctx.gestor.navegar('ficha', { id });
      else if (accion === 'coleccion') this.ctx.gestor.navegar('coleccion', { id });
      else if (accion === 'favorito') { this.ctx.guardarFavorito(id); actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe())); }
    });
    this.escuchar(this.#raiz.querySelector('.galeria-evento'), 'keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); this.#mover(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); this.#mover(1); }
    });
  }
  unmount() { super.unmount(); this.#raiz = this.#img = this.#contador = this.#prev = this.#sig = null; }
}
