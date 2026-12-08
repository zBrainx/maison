import { h } from '../utilidades/dom.js';
import { BarraFiltros } from './BarraFiltros.js';
import { FormularioAdmin } from './FormularioAdmin.js';
import { confirmar, mostrarContenido } from './Modal.js';

const formatoValor = (v) => (typeof v === 'boolean' ? (v ? 'Sí' : 'No') : Array.isArray(v) ? (v.join(', ') || '—') : (v === '' || v === null || v === undefined ? '—' : String(v)));

/**
 * Panel de administración dirigido por configuración: filtros + tabla + formulario de alta/edición +
 * acciones por fila con confirmación. Cada operación pasa por CasaDeModas, que valida y mantiene la integridad.
 *
 * config: { titulo, singular, descripcion?, creable?=true, editable?=true,
 *   listar(casa), id(r), columnas: [{ etiqueta, valor(r, casa) → string|Node }],
 *   filtros?(casa) → campos de BarraFiltros, filtrar?(r, valores, casa), ordenar?(a, b),
 *   campos (formulario), aDatos(r), crear(casa, payload), actualizar(casa, id, payload),
 *   validar?(payload), diagnosticar?(casa, payload), detalle?(r, casa) → [[etiqueta, valor]],
 *   acciones?(r, casa) → [{ clave, etiqueta, peligro?, confirmar?: {titulo, mensaje, boton}, ejecutar(casa, r) → mensaje }] }
 */
export class PanelCrud {
  #ctx; #c; #nivel; #raiz = null; #zonaForm; #zonaTabla; #conteo; #mensaje; #barra = null; #form = null;
  #valores = {}; #ac = new AbortController();
  static #n = 0;

  constructor(ctx, config, { nivel = 1 } = {}) { this.#ctx = ctx; this.#c = config; this.#nivel = nivel; }

  get #casa() { return this.#ctx.obtenerCasa(); }

  render() {
    const c = this.#c;
    const idTitulo = `panel-${++PanelCrud.#n}-t`;
    this.#mensaje = h('p', { class: 'panel-mensaje', role: 'status', tabindex: '-1' });
    this.#zonaForm = h('div', { class: 'zona-form' });
    this.#conteo = h('p', { class: 'conteo', role: 'status', 'aria-live': 'polite' });
    this.#zonaTabla = h('div', { class: 'zona-tabla' });
    const filtros = c.filtros?.(this.#casa);
    if (filtros) {
      this.#barra = new BarraFiltros({ campos: filtros, alCambiar: (v) => { this.#valores = v; this.#pintarTabla(); }, etiqueta: `Búsqueda y filtros de ${c.titulo.toLowerCase()}` });
      this.#valores = this.#barra.leer();
    }
    this.#raiz = h('section', { class: 'panel-crud', 'aria-labelledby': idTitulo },
      h('div', { class: 'panel-cabecera' },
        h(`h${this.#nivel === 1 ? 1 : 2}`, { id: idTitulo, texto: c.titulo }),
        c.creable !== false && h('button', { type: 'button', class: 'btn', datos: { accion: 'nuevo' }, texto: `Nuevo ${c.singular}` })),
      c.descripcion && h('p', { texto: c.descripcion }),
      this.#mensaje, this.#zonaForm, this.#barra?.nodo, this.#conteo, this.#zonaTabla);
    this.#pintarTabla();
    return this.#raiz;
  }

  mount() {
    this.#raiz.addEventListener('click', (e) => this.#alClic(e), { signal: this.#ac.signal });
  }

  destruir() { this.#ac.abort(); this.#barra?.destruir(); this.#form?.destruir(); this.#form = null; }

  // ---------- Tabla ----------
  #registros() {
    const c = this.#c;
    const lista = c.listar(this.#casa);
    const filtrada = c.filtrar && this.#barra ? lista.filter((r) => c.filtrar(r, this.#valores, this.#casa)) : lista;
    return { total: lista.length, filtrada: c.ordenar ? [...filtrada].sort(c.ordenar) : filtrada };
  }

  #pintarTabla() {
    const c = this.#c;
    const { total, filtrada } = this.#registros();
    this.#conteo.textContent = `${filtrada.length} ${filtrada.length === 1 ? 'registro' : 'registros'} de ${total}`;
    if (!total) {                                   // ausencia de registros
      this.#zonaTabla.replaceChildren(h('p', { class: 'vacio', texto: `Aún no hay ${c.plural ?? 'registros'}.` }));
      return;
    }
    if (!filtrada.length) {                         // sin resultados
      this.#zonaTabla.replaceChildren(h('div', { class: 'vacio' }, h('p', { texto: 'Ningún registro coincide con los filtros.' }),
        h('button', { type: 'button', class: 'btn', datos: { accion: 'restablecer' }, texto: 'Restablecer filtros' })));
      return;
    }
    const casa = this.#casa;
    const filas = filtrada.map((r) => {
      const id = c.id(r);
      const acciones = [
        h('button', { type: 'button', class: 'btn btn-secundario btn-chico', datos: { accion: 'consultar', id }, 'aria-label': `Consultar ${id}` }, 'Consultar'),
        c.editable !== false && h('button', { type: 'button', class: 'btn btn-secundario btn-chico', datos: { accion: 'editar', id }, 'aria-label': `Editar ${id}` }, 'Editar'),
        ...(c.acciones?.(r, casa) ?? []).map((a) => h('button', { type: 'button', class: `btn btn-secundario btn-chico ${a.peligro ? 'btn-peligro-sec' : ''}`, datos: { accion: 'custom', clave: a.clave, id }, 'aria-label': `${a.etiqueta} ${id}` }, a.etiqueta)),
      ];
      return h('tr', {}, c.columnas.map((col) => h('td', { datos: { etiqueta: col.etiqueta } }, col.valor(r, casa))), h('td', { class: 'acciones' }, h('div', { class: 'acciones-fila' }, acciones)));
    });
    this.#zonaTabla.replaceChildren(h('div', { class: 'tabla-contenedor', tabindex: '0', role: 'region', 'aria-label': `Tabla de ${c.titulo.toLowerCase()}` },
      h('table', { class: 'tabla' },
        h('caption', { class: 'solo-lectores', texto: c.titulo }),
        h('thead', {}, h('tr', {}, c.columnas.map((col) => h('th', { scope: 'col', texto: col.etiqueta })), h('th', { scope: 'col', texto: 'Acciones' }))),
        h('tbody', {}, filas))));
  }

  // ---------- Eventos ----------
  async #alClic(e) {
    const boton = e.target.closest('button[data-accion]');
    if (!boton || !this.#raiz.contains(boton)) return;
    const { accion, id, clave } = boton.dataset;
    if (accion === 'nuevo') this.#abrirFormulario('crear');
    else if (accion === 'editar') this.#abrirFormulario('editar', id);
    else if (accion === 'restablecer') this.#barra?.restablecer();
    else if (accion === 'consultar') await this.#consultar(id);
    else if (accion === 'custom') await this.#ejecutarAccion(id, clave);
  }

  #registro(id) { return this.#c.listar(this.#casa).find((r) => this.#c.id(r) === id); }

  async #consultar(id) {
    const r = this.#registro(id);
    if (!r) return;
    const pares = this.#c.detalle ? this.#c.detalle(r, this.#casa) : this.#detalleAutomatico(r);
    const dl = h('dl', { class: 'detalles' }, pares.flatMap(([etiqueta, valor]) => [
      h('dt', { texto: etiqueta }),
      h('dd', {}, Array.isArray(valor) && valor.length > 1 ? h('ul', { class: 'lista-simple' }, valor.map((v) => h('li', { texto: String(v) }))) : (valor instanceof Node ? valor : formatoValor(valor))),
    ]));
    await mostrarContenido({ titulo: `${this.#c.singular[0].toUpperCase()}${this.#c.singular.slice(1)} ${id}`, contenido: dl });
  }

  #detalleAutomatico(r) {
    const datos = this.#c.aDatos(r);
    return this.#c.campos.filter((f) => !f.visibleSi || f.visibleSi(datos))
      .map((f) => [f.etiqueta, f.formato ? f.formato(datos[f.clave], this.#casa) : datos[f.clave]]);
  }

  async #ejecutarAccion(id, clave) {
    const r = this.#registro(id);
    const accion = this.#c.acciones?.(r, this.#casa).find((a) => a.clave === clave);
    if (!r || !accion) return;
    if (accion.confirmar) {
      const ok = await confirmar({ titulo: accion.confirmar.titulo, mensaje: accion.confirmar.mensaje(r, this.#casa), textoConfirmar: accion.confirmar.boton ?? accion.etiqueta, peligroso: Boolean(accion.peligro) });
      if (!ok) return;
    }
    try {
      this.#avisar(accion.ejecutar(this.#casa, r), 'exito');
      if (this.#form && this.#formularioDe === id) this.#cerrarFormulario();
    } catch (error) {
      this.#avisar(error.message, 'error');      // la operación fue rechazada sin cambios parciales
    }
    this.#pintarTabla();
  }

  // ---------- Formulario ----------
  #formularioDe = null;

  #abrirFormulario(modo, id = null) {
    const c = this.#c;
    this.#form?.destruir();
    const registro = modo === 'editar' ? this.#registro(id) : null;
    if (modo === 'editar' && !registro) return;
    this.#formularioDe = id;
    const casa = () => this.#casa;
    const campos = c.campos.map((f) => ({ ...f, opciones: typeof f.opciones === 'function' ? (datos) => f.opciones(casa(), datos) : f.opciones }));
    this.#form = new FormularioAdmin({
      titulo: modo === 'crear' ? `Nuevo ${c.singular}` : `Editar ${c.singular}`,
      edicion: modo === 'editar', etiquetaEdicion: id ?? '',
      campos, valores: registro ? c.aDatos(registro) : c.valoresIniciales?.(this.#casa) ?? {},
      validar: c.validar,
      diagnosticar: c.diagnosticar ? (payload) => c.diagnosticar(casa(), payload) : null,
      alGuardar: (payload) => {
        const guardado = modo === 'crear' ? c.crear(casa(), payload) : c.actualizar(casa(), id, payload);
        this.#cerrarFormulario();
        this.#pintarTabla();
        this.#avisar(`${c.singular[0].toUpperCase()}${c.singular.slice(1)} ${modo === 'crear' ? 'registrado' : 'actualizado'}${guardado?.id ? `: ${guardado.id}` : ''}.`, 'exito');
      },
      alCancelar: () => { this.#cerrarFormulario(); this.#enfocarTitulo(); },
    });
    this.#zonaForm.replaceChildren(this.#form.nodo);
    this.#form.nodo.scrollIntoView?.({ block: 'nearest' });
    this.#form.enfocar();
  }

  #cerrarFormulario() {
    this.#form?.destruir();
    this.#form = null;
    this.#formularioDe = null;
    this.#zonaForm.replaceChildren();
  }

  #enfocarTitulo() {
    const t = this.#raiz.querySelector('h1, h2');
    t.setAttribute('tabindex', '-1');
    t.focus();
  }

  #avisar(texto, tipo) {
    this.#mensaje.textContent = texto;
    this.#mensaje.className = `panel-mensaje panel-mensaje-${tipo}`;
    this.#mensaje.focus();
  }
}
