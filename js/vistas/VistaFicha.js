import { VistaBase } from './VistaBase.js';
import { h } from '../utilidades/dom.js';
import { formatearMXN } from '../utilidades/formato.js';
import { crearBotonFavorito, actualizarBotonesFavorito, descripcionImagen } from '../componentes/TarjetaPrenda.js';

const MENU_POR_DIVISION = { Gala: 'haute', Novia: 'bridal', XV: 'quince' };

/** Ficha común de diseño: sirve para las tres divisiones gracias al polimorfismo de Prenda. */
export class VistaFicha extends VistaBase {
  #params; #prenda = null; #raiz = null; #imagenPrincipal = null;

  constructor(ctx, params = {}) {
    super(ctx);
    this.#params = params;
    const p = this.casa.obtenerPrenda(params.id);
    this.#prenda = p?.activo ? p : null;   // una prenda inactiva no se muestra en la parte pública
  }

  get titulo() { return this.#prenda?.nombre ?? 'Diseño no disponible'; }
  get opcionMenu() { return this.#prenda ? MENU_POR_DIVISION[this.#prenda.division] : 'maison'; }

  render() {
    const p = this.#prenda;
    const volver = h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'volver' } }, '← Volver');
    if (!p) {
      this.#raiz = h('article', { class: 'ficha' }, volver,
        h('h1', { texto: 'Diseño no disponible' }),
        h('p', { class: 'vacio', texto: 'Este diseño ya no está publicado o no existe.' }));
      return this.#raiz;
    }

    const casa = this.casa;
    const coleccion = casa.obtenerColeccion(p.coleccionId);
    const favorita = casa.favoritosDe().includes(p.id);
    const complementos = p.complementosPermitidos();
    const dato = (etiqueta, valor) => [h('dt', { texto: etiqueta }), h('dd', { texto: valor })];

    this.#imagenPrincipal = h('img', { src: p.imagenes[0], alt: descripcionImagen(p, 1), width: 600, height: 800, class: 'ficha-principal' });
    const miniaturas = p.imagenes.map((ruta, i) => h('button', {
      type: 'button', class: 'miniatura', 'aria-pressed': String(i === 0), 'aria-label': `Ver imagen ${i + 1} de ${p.imagenes.length}`,
      datos: { indice: i },
    }, h('img', { src: ruta, alt: '', width: 90, height: 120, loading: 'lazy' })));

    this.#raiz = h('article', { class: 'ficha' },
      volver,
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / ${coleccion?.nombre ?? p.division} / ${p.id}` }),
      h('div', { class: 'ficha-grid' },
        h('div', { class: 'galeria' }, this.#imagenPrincipal, h('div', { class: 'miniaturas', role: 'group', 'aria-label': 'Galería de imágenes' }, miniaturas)),
        h('div', { class: 'ficha-info' },
          h('p', { class: 'tarjeta-codigo', texto: p.id }),
          h('h1', { texto: p.nombre }),
          h('p', { class: 'ficha-precio' }, 'Precio base: ', h('strong', { texto: `${formatearMXN(p.precioBase)} MXN` })),
          h('p', { texto: p.descripcion }),
          p.inspiracion && h('p', {}, h('strong', { texto: 'Inspiración: ' }), p.inspiracion),
          h('h2', { texto: 'Detalles' }),
          h('dl', { class: 'detalles' },
            dato('Categoría', p.categoria), dato('Colección', coleccion?.nombre ?? '—'),
            dato('Material', p.material), dato('Color', p.color), dato('Silueta', p.silueta),
            p.detallesEspecificos().flatMap(({ etiqueta, valor }) => dato(etiqueta, valor)),
            dato('Disponibilidad', p.disponibilidad)),
          h('h2', { texto: 'Complementos compatibles' }),
          h('p', { texto: complementos.length ? complementos.join(', ') : 'Esta prenda no admite complementos adicionales.' }),
          h('div', { class: 'ficha-acciones' },
            h('button', { type: 'button', class: 'btn', datos: { accion: 'personalizar' } }, 'Personalizar'),
            h('button', { type: 'button', class: 'btn', datos: { accion: 'cita' } }, 'Solicitar cita'),
            crearBotonFavorito(p, favorita),
            coleccion && h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'coleccion' } }, 'Ver colección')))));
    return this.#raiz;
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const miniatura = e.target.closest('button[data-indice]');
      if (miniatura && this.#prenda) { this.#mostrarImagen(Number(miniatura.dataset.indice)); return; }
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const p = this.#prenda;
      const { gestor } = this.ctx;
      switch (boton.dataset.accion) {
        case 'volver': this.ctx.volver(p ? MENU_POR_DIVISION[p.division] : 'maison'); break;
        // Las acciones conservan el identificador de la prenda (se usará en Atelier y Salón Privado).
        case 'personalizar': gestor.navegar('atelier', { prendaId: p.id }); break;
        case 'cita': gestor.navegar('salon', { prendaId: p.id, division: p.division }); break;
        case 'coleccion': gestor.navegar('coleccion', { id: p.coleccionId }); break;
        case 'favorito':
          this.ctx.guardarFavorito(p.id);
          actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe()));
          break;
        default: break;
      }
    });
  }

  #mostrarImagen(indice) {
    const p = this.#prenda;
    this.#imagenPrincipal.src = p.imagenes[indice];
    this.#imagenPrincipal.alt = descripcionImagen(p, indice + 1);
    this.#raiz.querySelectorAll('button[data-indice]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.indice) === indice)));
  }

  unmount() { super.unmount(); this.#raiz = null; this.#imagenPrincipal = null; }
}
