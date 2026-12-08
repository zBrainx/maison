import { h } from '../utilidades/dom.js';

let contador = 0;

/**
 * Barra de búsqueda y filtros reutilizable (catálogos y colecciones).
 * campos: [{ clave, tipo: 'texto'|'select'|'numero', etiqueta, opciones?, sinTodos?, conservar? }]
 * `opciones` acepta valores simples o {valor, etiqueta}. `conservar` mantiene el campo al limpiar (p. ej. el orden).
 */
export class BarraFiltros {
  #form; #campos; #alCambiar; #prefijo;
  #ac = new AbortController();

  constructor({ campos, valores = {}, alCambiar, etiqueta = 'Búsqueda y filtros' }) {
    this.#campos = campos;
    this.#alCambiar = alCambiar;
    this.#prefijo = `filtro${++contador}`;
    this.#form = this.#construir(valores, etiqueta);
  }

  get nodo() { return this.#form; }

  static #normalizarOpciones(campo) {
    const base = (campo.opciones ?? []).map((o) => (typeof o === 'object' ? o : { valor: String(o), etiqueta: String(o) }));
    return campo.sinTodos ? base : [{ valor: '', etiqueta: 'Todos' }, ...base];
  }

  static valoresPorDefecto(campos) {
    return Object.fromEntries(campos.map((c) => [c.clave, c.tipo === 'select' && c.sinTodos ? BarraFiltros.#normalizarOpciones(c)[0]?.valor ?? '' : '']));
  }

  #construir(valores, etiqueta) {
    const porDefecto = BarraFiltros.valoresPorDefecto(this.#campos);
    const form = h('form', { class: 'filtros', role: 'search', 'aria-label': etiqueta, novalidate: true });
    for (const campo of this.#campos) {
      const id = `${this.#prefijo}-${campo.clave}`;
      const comunes = { id, name: campo.clave, 'aria-describedby': `${id}-error` };
      let control;
      if (campo.tipo === 'select') {
        const opciones = BarraFiltros.#normalizarOpciones(campo);
        control = h('select', comunes, opciones.map((o) => h('option', { value: o.valor, texto: o.etiqueta })));
        const pedido = valores[campo.clave] ?? porDefecto[campo.clave];
        control.value = opciones.some((o) => o.valor === pedido) ? pedido : porDefecto[campo.clave];
      } else if (campo.tipo === 'fecha') {
        control = h('input', { ...comunes, type: 'date' });
        control.value = valores[campo.clave] ?? '';
      } else if (campo.tipo === 'numero') {
        control = h('input', { ...comunes, type: 'number', min: 0, step: 500, inputmode: 'numeric' });
        control.value = valores[campo.clave] ?? '';
      } else {
        control = h('input', { ...comunes, type: 'search', autocomplete: 'off' });
        control.value = valores[campo.clave] ?? '';
      }
      form.append(h('div', { class: 'campo' },
        h('label', { for: id, texto: campo.etiqueta }), control,
        h('span', { class: 'campo-error', id: `${id}-error`, role: 'alert', hidden: true })));
    }
    form.append(h('div', { class: 'campo campo-accion' },
      h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'limpiar' } }, 'Limpiar filtros')));

    const { signal } = this.#ac;
    form.addEventListener('input', () => this.#alCambiar(this.leer()), { signal });
    form.addEventListener('submit', (e) => e.preventDefault(), { signal });
    form.addEventListener('click', (e) => { if (e.target.closest('[data-accion="limpiar"]')) this.restablecer(); }, { signal });
    return form;
  }

  leer() {
    return Object.fromEntries(this.#campos.map((c) => [c.clave, this.#form.elements[c.clave].value]));
  }

  /** Vuelve todos los campos a su valor inicial (menos los `conservar`) y avisa del cambio. */
  restablecer() {
    const porDefecto = BarraFiltros.valoresPorDefecto(this.#campos);
    for (const campo of this.#campos) {
      if (!campo.conservar) this.#form.elements[campo.clave].value = porDefecto[campo.clave];
    }
    this.#alCambiar(this.leer());
    this.#form.querySelector('input, select')?.focus();
  }

  mostrarErrores(errores = {}) {
    for (const campo of this.#campos) {
      const control = this.#form.elements[campo.clave];
      const aviso = this.#form.querySelector(`#${control.id}-error`);
      const mensaje = errores[campo.clave];
      aviso.textContent = mensaje ?? '';
      aviso.hidden = !mensaje;
      if (mensaje) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
    }
  }

  destruir() { this.#ac.abort(); }
}
