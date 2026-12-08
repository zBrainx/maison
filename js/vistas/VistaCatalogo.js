import { VistaBase } from './VistaBase.js';
import { h, encabezadoOculto } from '../utilidades/dom.js';
import { BarraFiltros } from '../componentes/BarraFiltros.js';
import { crearTarjetaPrenda, actualizarBotonesFavorito } from '../componentes/TarjetaPrenda.js';
import { filtrarPrendas, ordenarPrendas, opcionesDistintas, ORDENES_PRENDAS } from '../servicios/ConsultaCatalogo.js';

/** Un solo catálogo parametrizado por división (Gala, Novia, XV): evita triplicar código. */
const CONFIG = {
  Gala: {
    menuId: 'haute', titulo: 'Haute Couture',
    intro: 'Prendas de gala y ocasiones especiales: vestidos de noche, cóctel, alfombra roja y trajes exclusivos.',
    filtros: [['categoria', 'Categoría'], ['color', 'Color'], ['material', 'Material']],
  },
  Novia: {
    menuId: 'bridal', titulo: 'Bridal Couture',
    intro: 'Moda nupcial para ceremonia, civil y recepción, con servicio de prueba privada y confección exclusiva.',
    filtros: [['silueta', 'Silueta'], ['material', 'Tejido'], ['color', 'Color'], ['categoria', 'Categoría']],
  },
  XV: {
    menuId: 'quince', titulo: 'Quinceañera Couture',
    intro: 'Una división propia para la celebración de los quince años, organizada en seis líneas temáticas.',
    filtros: [['tematica', 'Temática'], ['silueta', 'Silueta'], ['material', 'Tejido'], ['color', 'Color']],
  },
};

export class VistaCatalogo extends VistaBase {
  #division; #config; #clave;
  #prendas = []; #colecciones = new Map();
  #raiz = null; #zona = null; #conteo = null; #barra = null;

  constructor(ctx, division) {
    super(ctx);
    this.#division = division;
    this.#config = CONFIG[division];
    this.#clave = `catalogo:${division}`;
  }

  get titulo() { return this.#config.titulo; }
  get opcionMenu() { return this.#config.menuId; }
  get claveFiltros() { return this.#clave; }

  render() {
    const casa = this.casa;
    this.#prendas = casa.prendas({ division: this.#division, soloActivas: true });
    this.#colecciones = new Map(casa.colecciones().map((c) => [c.id, c]));

    const cabecera = [
      h('p', { class: 'ruta', texto: `VÉSPERA Atelier / ${this.#config.titulo}` }),
      h('h1', { texto: this.#config.titulo }),
      h('p', { texto: this.#config.intro }),
    ];

    // Estado «ausencia de registros»: no hay nada que filtrar.
    if (!this.#prendas.length) {
      this.#raiz = h('article', {}, cabecera,
        h('p', { class: 'vacio', texto: 'Aún no hay diseños publicados en esta división.' }),
        h('button', { type: 'button', class: 'btn', datos: { destino: 'maison' } }, 'Volver a La Maison'));
      return this.#raiz;
    }

    const campos = [
      { clave: 'busqueda', tipo: 'texto', etiqueta: 'Buscar por nombre o código' },
      ...this.#config.filtros.map(([clave, etiqueta]) => ({ clave, tipo: 'select', etiqueta, opciones: opcionesDistintas(this.#prendas, clave) })),
      { clave: 'precioMin', tipo: 'numero', etiqueta: 'Precio mínimo (MXN)' },
      { clave: 'precioMax', tipo: 'numero', etiqueta: 'Precio máximo (MXN)' },
      { clave: 'orden', tipo: 'select', etiqueta: 'Ordenar por', opciones: ORDENES_PRENDAS, sinTodos: true, conservar: true },
    ];
    this.#barra = new BarraFiltros({
      campos, valores: this.ctx.estado.obtenerFiltros(this.#clave),
      alCambiar: (valores) => this.#actualizar(valores), etiqueta: `Búsqueda y filtros de ${this.#config.titulo}`,
    });
    this.#conteo = h('p', { class: 'conteo', role: 'status', 'aria-live': 'polite' });
    this.#zona = h('div', { class: 'resultados' });
    this.#raiz = h('article', {}, cabecera, this.#barra.nodo, this.#conteo, this.#zona);
    this.#actualizar(this.#barra.leer());
    return this.#raiz;
  }

  #actualizar(valores) {
    this.ctx.estado.guardarFiltros(this.#clave, valores);   // «Volver» desde una ficha los restaura
    const { resultados, errores } = filtrarPrendas(this.#prendas, valores);
    this.#barra.mostrarErrores(errores);
    const lista = ordenarPrendas(resultados, valores.orden);
    this.#conteo.textContent = `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'} de ${this.#prendas.length}`;

    if (!lista.length) {   // estado «sin resultados»
      this.#zona.replaceChildren(h('div', { class: 'vacio' },
        h('p', { texto: 'Ningún diseño coincide con la búsqueda y los filtros elegidos.' }),
        h('button', { type: 'button', class: 'btn', datos: { accion: 'restablecer' } }, 'Restablecer filtros')));
      return;
    }
    const favoritos = new Set(this.casa.favoritosDe());
    this.#zona.replaceChildren(encabezadoOculto(), h('div', { class: 'rejilla' },
      lista.map((p, i) => crearTarjetaPrenda(p, { coleccion: this.#colecciones.get(p.coleccionId), esFavorita: favoritos.has(p.id), prioridad: i < 4 }))));
  }

  mount() {
    this.escuchar(this.#raiz, 'click', (e) => {
      const destino = e.target.closest('button[data-destino]');
      if (destino) { this.ctx.gestor.navegar(destino.dataset.destino); return; }
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const { accion, id } = boton.dataset;
      if (accion === 'ver') this.ctx.gestor.navegar('ficha', { id });
      else if (accion === 'restablecer') this.#barra.restablecer();
      else if (accion === 'favorito') {
        this.ctx.guardarFavorito(id);
        actualizarBotonesFavorito(this.#raiz, new Set(this.casa.favoritosDe()));
      }
    });
  }

  unmount() {
    super.unmount();
    this.#barra?.destruir();
    this.#barra = null; this.#raiz = null; this.#zona = null;
  }
}
