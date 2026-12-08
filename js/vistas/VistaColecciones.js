import { VistaBase } from './VistaBase.js';
import { h, encabezadoOculto } from '../utilidades/dom.js';
import { BarraFiltros } from '../componentes/BarraFiltros.js';
import { filtrarColecciones, ordenarColecciones, opcionesDistintas, ORDENES_COLECCIONES } from '../servicios/ConsultaCatalogo.js';

const ETIQUETA_DIVISION = { Gala: 'Gala', Novia: 'Novia', XV: 'XV años' };

export function crearTarjetaColeccion(coleccion, prendasActivas) {
  return h('article', { class: 'tarjeta' },
    h('div', { class: 'tarjeta-img horizontal' },
      h('img', { src: coleccion.imagen, alt: `Imagen de la colección ${coleccion.nombre}`, width: 800, height: 520, loading: 'lazy', decoding: 'async' })),
    h('div', { class: 'tarjeta-cuerpo' },
      h('p', { class: 'tarjeta-codigo', texto: ETIQUETA_DIVISION[coleccion.division] }),
      h('h3', { class: 'tarjeta-titulo', texto: coleccion.nombre }),
      h('p', { class: 'tarjeta-meta', texto: `${coleccion.temporada} ${coleccion.anio}` }),
      h('p', { class: 'tarjeta-meta', texto: `${prendasActivas} ${prendasActivas === 1 ? 'prenda activa' : 'prendas activas'}` }),
      h('div', { class: 'tarjeta-acciones' },
        h('button', { type: 'button', class: 'btn', datos: { accion: 'abrir', id: coleccion.id }, 'aria-label': `Ver colección: ${coleccion.nombre}` }, 'Ver colección'))));
}

export class VistaColecciones extends VistaBase {
  static CLAVE = 'colecciones';
  #colecciones = []; #raiz = null; #zona = null; #conteo = null; #barra = null;

  get titulo() { return 'Colecciones'; }
  get claveFiltros() { return VistaColecciones.CLAVE; }

  render() {
    this.#colecciones = this.casa.colecciones({ soloActivas: true });
    const cabecera = [
      h('p', { class: 'ruta', texto: 'VÉSPERA Atelier / Colecciones' }),
      h('h1', { texto: 'Colecciones' }),
      h('p', { texto: 'La producción creativa de la casa, organizada por temporada y temática.' }),
    ];
    if (!this.#colecciones.length) {
      this.#raiz = h('article', {}, cabecera, h('p', { class: 'vacio', texto: 'Aún no hay colecciones publicadas.' }));
      return this.#raiz;
    }
    const campos = [
      { clave: 'busqueda', tipo: 'texto', etiqueta: 'Buscar por nombre' },
      { clave: 'division', tipo: 'select', etiqueta: 'División', opciones: opcionesDistintas(this.#colecciones, 'division').map((d) => ({ valor: d, etiqueta: ETIQUETA_DIVISION[d] })) },
      { clave: 'temporada', tipo: 'select', etiqueta: 'Temporada', opciones: opcionesDistintas(this.#colecciones, 'temporada') },
      { clave: 'anio', tipo: 'select', etiqueta: 'Año', opciones: opcionesDistintas(this.#colecciones, 'anio', { descendente: true }) },
      { clave: 'orden', tipo: 'select', etiqueta: 'Ordenar por', opciones: ORDENES_COLECCIONES, sinTodos: true, conservar: true },
    ];
    this.#barra = new BarraFiltros({
      campos, valores: this.ctx.estado.obtenerFiltros(VistaColecciones.CLAVE),
      alCambiar: (v) => this.#actualizar(v), etiqueta: 'Búsqueda y filtros de colecciones',
    });
    this.#conteo = h('p', { class: 'conteo', role: 'status', 'aria-live': 'polite' });
    this.#zona = h('div', { class: 'resultados' });
    this.#raiz = h('article', {}, cabecera, this.#barra.nodo, this.#conteo, this.#zona);
    this.#actualizar(this.#barra.leer());
    return this.#raiz;
  }

  #actualizar(valores) {
    this.ctx.estado.guardarFiltros(VistaColecciones.CLAVE, valores);
    const lista = ordenarColecciones(filtrarColecciones(this.#colecciones, valores), valores.orden);
    this.#conteo.textContent = `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'} de ${this.#colecciones.length}`;
    if (!lista.length) {
      this.#zona.replaceChildren(h('div', { class: 'vacio' },
        h('p', { texto: 'Ninguna colección coincide con los filtros elegidos.' }),
        h('button', { type: 'button', class: 'btn', datos: { accion: 'restablecer' } }, 'Restablecer filtros')));
      return;
    }
    this.#zona.replaceChildren(encabezadoOculto(), h('div', { class: 'rejilla' }, lista.map((c) => crearTarjetaColeccion(c, this.casa.prendasActivasDe(c.id)))));
  }

  mount() {
    if (!this.#zona) return;
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      if (boton.dataset.accion === 'abrir') this.ctx.gestor.navegar('coleccion', { id: boton.dataset.id });
      else if (boton.dataset.accion === 'restablecer') this.#barra.restablecer();
    });
  }

  unmount() { super.unmount(); this.#barra?.destruir(); this.#barra = null; this.#raiz = null; this.#zona = null; }
}
