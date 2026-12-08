import { h } from '../utilidades/dom.js';
import { ErrorValidacion } from '../modelo/validaciones.js';
import { recolectarErroresDeCampo } from '../utilidades/errores.js';
import { confirmar } from './Modal.js';

let contador = 0;

const aOpciones = (lista) => lista.map((o) => (typeof o === 'object' ? o : { valor: String(o), etiqueta: String(o) }));

/**
 * Formulario de alta/edición dirigido por configuración.
 * campos: [{ clave, etiqueta, tipo: texto|area|numero|fecha|select|checkbox|lista|multi, opciones?, soloCrear?,
 *            visibleSi?(datos), ayuda?, requerido?, porDefecto?, ejemplo?, max? }]
 * `opciones` puede ser función (datos) => lista, para listas que dependen de otros campos.
 * Reglas: valida el registro COMPLETO antes de guardar, muestra cada error junto a su campo,
 * conserva lo escrito si hay errores y ofrece Guardar, Cancelar y Limpiar.
 */
export class FormularioAdmin {
  #opc; #campos; #controles = []; #form; #resumen; #dirty = false; #ac = new AbortController(); #prefijo;

  /**
   * @param {object} opc { titulo, campos, valores, edicion, etiquetaEdicion, alGuardar(payload), alCancelar(),
   *                       validar?(payload), diagnosticar?(payload) → errores, ejemplos? }
   */
  constructor(opc) {
    this.#opc = opc;
    this.#campos = opc.campos;
    this.#prefijo = `fa${++contador}`;
    this.#form = this.#construir();
    this.#sincronizar();
  }

  get nodo() { return this.#form; }
  get modificado() { return this.#dirty; }

  #valorPorDefecto(campo) {
    if (campo.porDefecto !== undefined) return campo.porDefecto;
    return { checkbox: false, lista: [], multi: [] }[campo.tipo] ?? '';
  }

  #construir() {
    const { titulo, valores = {}, edicion = false, etiquetaEdicion = '' } = this.#opc;
    const form = h('form', { class: 'form-admin', novalidate: true, 'aria-labelledby': `${this.#prefijo}-titulo` });
    form.append(
      h('div', { class: 'form-cabecera' },
        h('h3', { id: `${this.#prefijo}-titulo`, texto: titulo }),
        edicion && h('span', { class: 'modo-edicion', texto: `Modo edición${etiquetaEdicion ? `: ${etiquetaEdicion}` : ''}` })),
      this.#resumen = h('p', { class: 'form-resumen', role: 'alert', tabindex: '-1', hidden: true }));

    const rejilla = h('div', { class: 'form-rejilla' });
    this.#campos.forEach((campo, i) => {
      const id = `${this.#prefijo}-${i}`;
      const valor = valores[campo.clave] ?? this.#valorPorDefecto(campo);
      const control = this.#crearControl(campo, id, valor);
      if (campo.soloCrear && edicion) control.bloquear();
      const ancho = ['area', 'lista', 'multi'].includes(campo.tipo) ? 'ancho' : '';
      const envoltorio = h('div', { class: `campo ${ancho}` },
        campo.tipo === 'multi' || campo.tipo === 'checkbox' ? control.nodo : [
          h('label', { for: id }, campo.etiqueta, campo.requerido && h('span', { class: 'req', 'aria-hidden': 'true', texto: ' *' })),
          control.nodo],
        campo.ayuda && h('span', { class: 'campo-ayuda', id: `${id}-ayuda`, texto: campo.ayuda }),
        h('span', { class: 'campo-error', id: `${id}-error`, role: 'alert', hidden: true }));
      this.#controles.push({ campo, id, control, envoltorio });
      rejilla.append(envoltorio);
    });
    form.append(rejilla);
    form.append(h('div', { class: 'form-acciones' },
      h('button', { type: 'submit', class: 'btn', texto: 'Guardar' }),
      h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'cancelar' }, texto: 'Cancelar' }),
      h('button', { type: 'button', class: 'btn btn-secundario', datos: { accion: 'limpiar' }, texto: 'Limpiar' }),
      h('span', { class: 'campo-ayuda', texto: '* obligatorio' })));

    const { signal } = this.#ac;
    form.addEventListener('input', () => { this.#dirty = true; this.#sincronizar(); }, { signal });
    form.addEventListener('submit', (e) => { e.preventDefault(); this.#enviar(); }, { signal });
    form.addEventListener('click', (e) => {
      const accion = e.target.closest('button[data-accion]')?.dataset.accion;
      if (accion === 'limpiar') this.limpiar();
      if (accion === 'cancelar') this.cancelar();
    }, { signal });
    return form;
  }

  #crearControl(campo, id, valor) {
    const comunes = { id, name: campo.clave, 'aria-describedby': [campo.ayuda && `${id}-ayuda`, `${id}-error`].filter(Boolean).join(' ') };
    const sencillo = (nodo, leer, escribir) => ({ nodo, leer, escribir, bloquear: () => { nodo.disabled = true; }, foco: () => nodo.focus() });
    switch (campo.tipo) {
      case 'area': case 'lista': {
        const nodo = h('textarea', { ...comunes, rows: campo.tipo === 'lista' ? 4 : 3, maxlength: campo.max });
        const aTexto = (v) => (Array.isArray(v) ? v.join('\n') : String(v ?? ''));
        nodo.value = aTexto(valor);
        return sencillo(nodo,
          () => (campo.tipo === 'lista' ? nodo.value.split('\n').map((l) => l.trim()).filter(Boolean) : nodo.value),
          (v) => { nodo.value = aTexto(v); });
      }
      case 'select': {
        const nodo = h('select', comunes);
        const control = sencillo(nodo, () => nodo.value, (v) => { nodo.value = v; });
        control.pintarOpciones = (lista, conservar) => {
          const anterior = conservar ? nodo.value : valor;
          nodo.replaceChildren(...aOpciones(lista).map((o) => h('option', { value: o.valor, texto: o.etiqueta })));
          nodo.value = aOpciones(lista).some((o) => o.valor === String(anterior)) ? String(anterior) : (aOpciones(lista)[0]?.valor ?? '');
        };
        if (typeof campo.opciones !== 'function') control.pintarOpciones(campo.opciones ?? [], false);
        return control;
      }
      case 'checkbox': {
        const nodo = h('input', { ...comunes, type: 'checkbox' });
        nodo.checked = Boolean(valor);
        const control = sencillo(h('label', { class: 'casilla', for: id }, nodo, ' ', campo.etiqueta), () => nodo.checked, (v) => { nodo.checked = Boolean(v); });
        control.bloquear = () => { nodo.disabled = true; };
        control.foco = () => nodo.focus();
        return control;
      }
      case 'multi': {
        const marcas = aOpciones(campo.opciones ?? []).map((o, i) => {
          const c = h('input', { type: 'checkbox', id: `${id}-${i}`, value: o.valor });
          c.checked = (valor ?? []).includes(o.valor);
          return { c, nodo: h('label', { class: 'casilla', for: `${id}-${i}` }, c, ' ', o.etiqueta) };
        });
        const nodo = h('fieldset', { class: 'grupo-casillas', id, 'aria-describedby': comunes['aria-describedby'] }, h('legend', { texto: campo.etiqueta }), marcas.map((m) => m.nodo));
        return {
          nodo, leer: () => marcas.filter((m) => m.c.checked).map((m) => m.c.value),
          escribir: (v) => marcas.forEach((m) => { m.c.checked = (v ?? []).includes(m.c.value); }),
          bloquear: () => marcas.forEach((m) => { m.c.disabled = true; }), foco: () => marcas[0]?.c.focus(),
        };
      }
      default: {   // texto, numero, fecha
        const tipo = { numero: 'number', fecha: 'date' }[campo.tipo] ?? 'text';
        const nodo = h('input', { ...comunes, type: tipo, step: campo.tipo === 'numero' ? 'any' : null, maxlength: campo.max, inputmode: campo.tipo === 'numero' ? 'decimal' : null });
        nodo.value = String(valor ?? '');
        return sencillo(nodo, () => (campo.tipo === 'numero' ? nodo.value : nodo.value.trim()), (v) => { nodo.value = String(v ?? ''); });
      }
    }
  }

  /** Lectura de TODOS los controles (también los ocultos), para evaluar visibilidad y opciones dependientes. */
  #leerTodo() { return Object.fromEntries(this.#controles.map(({ campo, control }) => [campo.clave, control.leer()])); }

  /** Solo los campos visibles forman el registro que se valida y se guarda (cada control se lee por separado). */
  leer() {
    const todo = this.#leerTodo();
    return Object.fromEntries(this.#controles
      .filter(({ campo }) => !campo.visibleSi || campo.visibleSi(todo))
      .map(({ campo, control }) => [campo.clave, control.leer()]));
  }

  #sincronizar() {
    const datos = this.#leerTodo();
    for (const { campo, control, envoltorio } of this.#controles) {
      envoltorio.hidden = Boolean(campo.visibleSi) && !campo.visibleSi(datos);
      if (typeof campo.opciones === 'function' && control.pintarOpciones) {
        const lista = campo.opciones(datos);
        const firma = JSON.stringify(lista);
        if (control.firma !== firma) {
          const primera = control.firma === undefined;
          control.firma = firma;
          control.pintarOpciones(lista, !primera);
        }
      }
    }
  }

  async #enviar() {
    this.limpiarErrores();
    const payload = this.leer();
    try {
      await this.#opc.alGuardar(payload);
    } catch (error) {
      this.#mostrarError(error, payload);
    }
  }

  #mostrarError(error, payload) {
    let errores = {};
    if (this.#opc.diagnosticar) errores = this.#opc.diagnosticar(payload);
    if (!Object.keys(errores).length && error instanceof ErrorValidacion && this.#opc.validar) {
      errores = recolectarErroresDeCampo(this.#opc.validar, payload, this.#ejemplos());
    }
    if (!Object.keys(errores).length) errores = error?.campo ? { [error.campo]: error.message } : { _general: error?.message ?? 'No se pudo guardar.' };
    this.#pintarErrores(errores);
  }

  #ejemplos() {
    if (this.#opc.ejemplos) return this.#opc.ejemplos;
    const base = { texto: 'Ejemplo', area: 'Ejemplo', numero: '1', fecha: '2000-01-01', checkbox: true, lista: ['uno', 'dos'], multi: [], select: '' };
    return Object.fromEntries(this.#campos.map((c) => [c.clave, c.ejemplo ?? base[c.tipo]]));
  }

  #pintarErrores(errores) {
    const generales = [];
    let primero = null;
    for (const [clave, mensaje] of Object.entries(errores)) {
      const dueno = this.#controles.find(({ campo, envoltorio }) => campo.clave === clave && !envoltorio.hidden);
      if (!dueno) { generales.push(mensaje); continue; }
      const aviso = dueno.envoltorio.querySelector('.campo-error');
      aviso.textContent = mensaje; aviso.hidden = false;
      dueno.envoltorio.querySelector('input, select, textarea')?.setAttribute('aria-invalid', 'true');
      primero ??= dueno;
    }
    const total = Object.keys(errores).length;
    this.#resumen.textContent = generales.length ? generales.join(' ') : `Revisa ${total === 1 ? 'el campo marcado' : `los ${total} campos marcados`}: no se guardó ningún cambio.`;
    this.#resumen.hidden = false;
    if (primero) primero.control.foco(); else this.#resumen.focus();
  }

  limpiarErrores() {
    this.#resumen.hidden = true; this.#resumen.textContent = '';
    this.#form.querySelectorAll('.campo-error').forEach((n) => { n.hidden = true; n.textContent = ''; });
    this.#form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
  }

  /** Vacía los campos editables (los bloqueados en edición no se tocan). */
  limpiar() {
    for (const { campo, control } of this.#controles) {
      if (campo.soloCrear && this.#opc.edicion) continue;
      control.escribir(this.#valorPorDefecto(campo));
    }
    this.limpiarErrores();
    this.#dirty = true;
    this.#sincronizar();
    this.#controles.find(({ envoltorio }) => !envoltorio.hidden)?.control.foco();
  }

  async cancelar() {
    if (this.#dirty) {
      const descartar = await confirmar({ titulo: 'Descartar cambios', mensaje: 'Hay cambios sin guardar. ¿Quieres descartarlos?', textoConfirmar: 'Descartar', textoCancelar: 'Seguir editando', peligroso: true });
      if (!descartar) return;
    }
    this.#opc.alCancelar();
  }

  enfocar() { this.#controles.find(({ envoltorio, control }) => !envoltorio.hidden && control.foco)?.control.foco(); }
  destruir() { this.#ac.abort(); }
}
