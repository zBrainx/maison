import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { disenosDestacados } from '../servicios/ConsultaCatalogo.js';

const ACCESOS = [
  { etiqueta: 'Gala', texto: 'Alta costura para ocasiones especiales.', destino: 'haute' },
  { etiqueta: 'Novia', texto: 'Moda nupcial y confección exclusiva.', destino: 'bridal' },
  { etiqueta: 'XV años', texto: 'Vestidos para una celebración única.', destino: 'quince' },
];

export class VistaMaison extends VistaBase {
  #raiz = null;

  get titulo() { return 'La Maison'; }

  render() {
    const casa = this.casa;
    const identidad = casa.identidad;
    const ind = casa.indicadores();
    const colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));
    const favoritos = new Set(casa.favoritosDe());
    const destacados = disenosDestacados(casa.prendas({ soloActivas: true }));

    const contador = (valor, rotulo) => h('div', {}, h('dd', { texto: String(valor) }), h('dt', { texto: rotulo }));

    this.#raiz = h('article', { class: 'maison' },
      identidad && h('div', { class: 'hero' },
        h('img', { src: identidad.imagenPrincipal, alt: `Imagen de portada de ${identidad.nombre} (ilustración de marcador de posición)`, width: 800, height: 520, loading: 'eager' })),
      h('p', { class: 'ruta', texto: 'VÉSPERA Atelier / La Maison' }),
      h('h1', { texto: identidad?.lema ?? 'La belleza de lo extraordinario' }),
      identidad && h('div', { class: 'maison-texto' },
        h('p', { texto: identidad.historia }),
        h('p', { texto: identidad.filosofia }),
        h('p', { class: 'firma' }, 'Dirección creativa: ', h('strong', { texto: identidad.directorCreativo }), ' (personaje ficticio)')),
      h('section', { 'aria-labelledby': 'maison-divisiones' },
        h('h2', { id: 'maison-divisiones', texto: 'Nuestras divisiones' }),
        h('div', { class: 'accesos' }, ACCESOS.map((a) => h('button', { type: 'button', class: 'acceso', datos: { destino: a.destino } },
          h('strong', { texto: a.etiqueta }), h('span', { texto: a.texto }))))),
      h('section', { 'aria-labelledby': 'maison-destacados' },
        h('h2', { id: 'maison-destacados', texto: 'Diseños destacados' }),
        destacados.length
          ? h('div', { class: 'rejilla', id: 'destacados' }, destacados.map((p, i) => crearTarjetaPrenda(p, { coleccion: colecciones.get(p.coleccionId), esFavorita: favoritos.has(p.id), prioridad: i < 3 })))
          : h('p', { class: 'vacio', texto: 'Aún no hay diseños publicados.' })),
      h('section', { 'aria-labelledby': 'maison-cifras' },
        h('h2', { id: 'maison-cifras', texto: 'La Maison en cifras' }),
        h('dl', { class: 'indicadores' }, contador(ind.prendasActivas, 'Diseños activos'), contador(ind.coleccionesActivas, 'Colecciones activas'))));
    return this.#raiz;
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const acceso = e.target.closest('button[data-destino]');
      if (acceso) { this.ctx.gestor.navegar(acceso.dataset.destino); return; }
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      if (boton.dataset.accion === 'ver') this.ctx.gestor.navegar('ficha', { id: boton.dataset.id });
      if (boton.dataset.accion === 'favorito') {
        this.ctx.guardarFavorito(boton.dataset.id);
        actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe()));
      }
    });
  }

  unmount() { super.unmount(); this.#raiz = null; }
}
