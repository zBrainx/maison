import { VistaBase } from './VistaBase.js';
import { h, encabezadoOculto } from '../utilidades/dom.js';
import { BarraFiltros } from '../componentes/BarraFiltros.js';

/**
 * Listado con búsqueda y filtros para Savoir-Faire, Runway Experience y Fashion Journal.
 * cfg: { clave, menuId, titulo, intro, detalle (id de vista), cargar(casa), campos(items, casa),
 *        filtrar(items, valores, casa) → lista ya ordenada, tarjeta(item, casa) → Node,
 *        vacio, extra?(items, casa) → Node (p. ej. el calendario) }
 */
export class VistaListaEditorial extends VistaBase {
  #cfg; #items = []; #raiz = null; #zona = null; #conteo = null; #barra = null;

  constructor(ctx, cfg) { super(ctx); this.#cfg = cfg; }
  get titulo() { return this.#cfg.titulo; }
  get opcionMenu() { return this.#cfg.menuId; }
  get claveFiltros() { return this.#cfg.clave; }

  render() {
    const c = this.#cfg; const casa = this.casa;
    this.#items = c.cargar(casa);
    const cabecera = [h('p', { class: 'ruta', texto: `VÉSPERA Atelier / ${c.titulo}` }), h('h1', { texto: c.titulo }), h('p', { texto: c.intro })];
    if (!this.#items.length) {            // ausencia de registros
      this.#raiz = h('article', {}, cabecera, h('p', { class: 'vacio', texto: c.vacio }));
      return this.#raiz;
    }
    this.#barra = new BarraFiltros({
      campos: c.campos(this.#items, casa), valores: this.ctx.estado.obtenerFiltros(c.clave),
      alCambiar: (v) => this.#actualizar(v), etiqueta: `Búsqueda y filtros de ${c.titulo}`,
    });
    this.#conteo = h('p', { class: 'conteo', role: 'status', 'aria-live': 'polite' });
    this.#zona = h('div', { class: 'resultados' });
    this.#raiz = h('article', {}, cabecera, this.#barra.nodo, this.#conteo, this.#zona, c.extra?.(this.#items, casa));
    this.#actualizar(this.#barra.leer());
    return this.#raiz;
  }

  #actualizar(valores) {
    const c = this.#cfg; const casa = this.casa;
    this.ctx.estado.guardarFiltros(c.clave, valores);
    const lista = c.filtrar(this.#items, valores, casa);
    this.#conteo.textContent = `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'} de ${this.#items.length}`;
    if (!lista.length) {                  // sin resultados
      this.#zona.replaceChildren(h('div', { class: 'vacio' }, h('p', { texto: 'Nada coincide con la búsqueda y los filtros elegidos.' }),
        h('button', { type: 'button', class: 'btn', datos: { accion: 'restablecer' }, texto: 'Restablecer filtros' })));
      return;
    }
    this.#zona.replaceChildren(encabezadoOculto(), h('div', { class: 'rejilla' }, lista.map((item) => c.tarjeta(item, casa))));
  }

  mount() {
    if (!this.#barra) return;
    this.escuchar(this.#raiz, 'click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      if (boton.dataset.accion === 'abrir') this.ctx.gestor.navegar(this.#cfg.detalle, { id: boton.dataset.id });
      else if (boton.dataset.accion === 'restablecer') this.#barra.restablecer();
    });
  }

  unmount() { super.unmount(); this.#barra?.destruir(); this.#barra = null; this.#raiz = this.#zona = null; }
}
